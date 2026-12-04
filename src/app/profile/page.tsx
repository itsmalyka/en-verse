import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import ProfileCard from "@/components/profile-card";
import Screen from "@/components/screen";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Your profile · EN-verse" };

export default function ProfilePage() {
  return (
    <Screen>
      <Suspense fallback={<p>Loading your profile…</p>}>
        <Profile />
      </Suspense>
    </Screen>
  );
}

async function Profile() {
  const { profile, onboarded } = await requireProfile();
  if (!onboarded) redirect("/welcome");

  return (
    <div className="flex flex-col gap-3">
      <ProfileCard profile={profile} />
      <Link href="/welcome" className="rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 px-4 py-2.5 text-center font-medium">
        Edit profile
      </Link>
      <Link href="/home" className="rounded-xl border border-white/20 px-4 py-2.5 text-center">
        Back to the lounge
      </Link>
      <form action={signOut}>
        <button type="submit" className="w-full text-sm text-white/70 underline underline-offset-4">Sign out</button>
      </form>
    </div>
  );
}
