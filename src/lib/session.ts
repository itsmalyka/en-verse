import { redirect } from "next/navigation";
import { PROFILE_COLUMNS, toProfile } from "./profile";
import { isSupabaseConfigured } from "./supabase/env";
import { createClient } from "./supabase/server";

/** The signed-in user and their profile. Sends everyone else to /login. */
export async function requireProfile() {
  if (!isSupabaseConfigured) redirect("/login");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const { data, error } = await supabase
    .from("profiles")
    .select(`${PROFILE_COLUMNS}, onboarding_step`)
    .eq("id", auth.claims.sub)
    .single();
  if (error) throw new Error(`Couldn't load your profile: ${error.message}`);

  const progress = data as unknown as { onboarded_at: string | null; onboarding_step: number };

  return {
    userId: auth.claims.sub,
    profile: toProfile(data),
    onboarded: Boolean(progress.onboarded_at),
    savedStep: progress.onboarding_step,
  };
}
