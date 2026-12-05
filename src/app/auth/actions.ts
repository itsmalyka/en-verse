"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  error?: string;
  message?: string;
  email?: string;
  /** Sign-up found an account with this email already. */
  exists?: boolean;
};

const NOT_CONFIGURED = "Sign-in isn't set up yet. Add your Supabase keys to .env.local.";

// Supabase's own wording is technical, so each case gets a friendlier line.
const MESSAGES: Record<string, string> = {
  // Supabase doesn't say which of the two was wrong, so neither do we.
  invalid_credentials: "Hmm, that email and password don't match. Check for typos and try again ✦",
  email_exists: "You're already one of us! An account with this email exists, so sign in instead.",
  user_already_exists: "You're already one of us! An account with this email exists, so sign in instead.",
  email_address_invalid: "That email doesn't look right. Mind checking it?",
  validation_failed: "That email doesn't look right. Mind checking it?",
  weak_password: "That password is a bit too easy to guess. Try a longer one.",
  over_request_rate_limit: "Too many tries in a row. Take a short breather, then try again.",
  email_not_confirmed: "Please confirm your email first. Check your inbox.",
  user_banned: "This account can't sign in right now.",
  signup_disabled: "New sign-ups are closed for now.",
};

function friendly(error: { code?: string; name?: string }) {
  if (error.name === "AuthRetryableFetchError") return "We couldn't reach EN-verse. Check your connection and try again.";
  return MESSAGES[error.code ?? ""] ?? "Something went wrong on our side. Please try again in a moment.";
}

function read(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = read(formData, "email").trim();
  const password = read(formData, "password");
  if (!email || !password) return { error: "Enter your email and password.", email };
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: friendly(error), email };

  revalidatePath("/", "layout");
  redirect("/home");
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = read(formData, "email").trim();
  const password = read(formData, "password");
  const fail = (error: string) => ({ error, email });

  if (!email) return fail("Enter your email.");
  if (password.length < 8) return fail("Use at least 8 characters for your password.");
  if (!isSupabaseConfigured || !isAdminConfigured) return fail(NOT_CONFIGURED);

  // Created already confirmed, so no email is sent and they can sign in right away.
  const { error } = await createAdminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) return { ...fail(friendly(error)), exists: error.code === "email_exists" || error.code === "user_already_exists" };

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) return fail("Your account is ready, but we couldn't sign you in. Try signing in.");

  revalidatePath("/", "layout");
  redirect("/welcome");
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
