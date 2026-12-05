"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAlbums } from "@/lib/albums";
import { EMPTY_PROFILE, MEMBERS, STEP_FIELDS, profileError, toProfile, type Profile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { supabase, userId: data.claims.sub };
}

type Result = { error?: string };

const albumNames = async () => (await getAlbums()).map((album) => album.name);

// Stands in for the answers a person hasn't reached yet, so one step can be
// checked with the same rules as a whole profile.
const PLACEHOLDER: Profile = { ...EMPTY_PROFILE, username: "abc", display_name: "a", biases: [MEMBERS[0]] };

/** Trims the input and keeps only known fields. Null if the types are wrong. */
function clean(input: Profile): Profile | null {
  // The input comes over the network, so wrong types are possible.
  try {
    const profile = toProfile(input);
    profile.username = profile.username.trim().toLowerCase();
    profile.display_name = profile.display_name.trim();
    profile.badge = profile.badge.trim();
    profile.favorite_songs = profile.favorite_songs.map((song) => song.trim()).filter(Boolean);
    return profile;
  } catch {
    return null;
  }
}

async function write(values: Partial<Profile>, progress: { onboarding_step?: number; onboarded_at?: string }): Promise<Result> {
  const { supabase, userId } = await signedIn();

  // An uploaded photo must be in the user's own folder.
  if (values.avatar && !values.avatar.startsWith("preset:") && !values.avatar.startsWith(`${userId}/`)) {
    return { error: "Choose your photo again." };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ ...values, ...progress })
    .eq("id", userId)
    .select("id");

  if (error?.code === "23505") return { error: "That username is taken. Try another." };
  if (error || !data.length) return { error: "Couldn't save your profile. Try again." };

  revalidatePath("/home");
  revalidatePath("/profile");
  return {};
}

/** Saves the answers from one welcome step as soon as it's finished. */
export async function saveStep(step: number, input: Profile): Promise<Result> {
  const fields = STEP_FIELDS[step];
  const profile = clean(input);
  if (!fields || !profile) return { error: "Something in your profile isn't valid." };

  const values = Object.fromEntries(fields.map((key) => [key, profile[key]])) as Partial<Profile>;
  try {
    // Only the album step needs the list.
    const albums = fields.includes("favorite_albums") ? await albumNames() : [];
    const problem = profileError({ ...PLACEHOLDER, ...values }, albums);
    if (problem) return { error: problem };
  } catch {
    return { error: "Something in your profile isn't valid." };
  }

  return write(values, { onboarding_step: step + 1 });
}

/** The last step: checks the whole profile and marks onboarding as done. */
export async function saveProfile(input: Profile): Promise<Result> {
  const profile = clean(input);
  if (!profile) return { error: "Something in your profile isn't valid." };
  try {
    const problem = profileError(profile, await albumNames());
    if (problem) return { error: problem };
  } catch {
    return { error: "Something in your profile isn't valid." };
  }

  return write(profile, { onboarded_at: new Date().toISOString() });
}
