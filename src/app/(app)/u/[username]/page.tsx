import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProfileCard from "@/components/profile-card";
import { PROFILE_COLUMNS, USERNAME_PATTERN, toProfile } from "@/lib/profile";
import { requireProfile } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import ProfileActions from "./profile-actions";

export const metadata: Metadata = { title: "Profile · EN-verse" };

export default function PersonPage({ params }: PageProps<"/u/[username]">) {
  return (
    <div className="h-full overflow-y-auto p-4 pt-[max(1rem,env(safe-area-inset-top))] md:p-8">
      <div className="mx-auto flex max-w-md flex-col gap-3">
        <Suspense fallback={<p>Opening profile…</p>}>
          <Person params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Person({ params }: { params: Promise<{ username: string }> }) {
  const [{ username }, { userId }] = await Promise.all([params, requireProfile()]);
  if (!USERNAME_PATTERN.test(username)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(`id, ${PROFILE_COLUMNS}`)
    .eq("username", username)
    .not("onboarded_at", "is", null)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load this profile: ${error.message}`);
  if (!data) notFound();
  const { id } = data as unknown as { id: string };

  return (
    <>
      <ProfileActions id={id} mine={id === userId}>
        <ProfileCard profile={toProfile(data)} />
      </ProfileActions>
      {id === userId && (
        <Link href="/profile" className="rounded-xl border border-white/20 px-4 py-3 text-center text-sm font-medium">
          Go to your profile
        </Link>
      )}
    </>
  );
}
