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
};

const NOT_CONFIGURED = "Sign-in isn't set up yet. Add your Supabase keys to .env.local.";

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
  if (error) return { error: error.message, email };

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
  if (error) return fail(error.message);

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) return fail(signInError.message);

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
