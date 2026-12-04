import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Avatar from "@/components/avatar";
import Screen from "@/components/screen";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "The lounge · EN-verse" };

export default function HomePage() {
  return (
    <Screen>
      <Suspense fallback={<p>Opening the lounge…</p>}>
        <Lounge />
      </Suspense>
    </Screen>
  );
}

async function Lounge() {
  const { profile, onboarded } = await requireProfile();
  if (!onboarded) redirect("/welcome");

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <Avatar avatar={profile.avatar} accessory={profile.accessory} color={profile.color} />
      <h1 className="text-2xl font-semibold">Hi, {profile.display_name}.</h1>
      <p className="text-white/70">You&apos;re in the lounge. More of your universe is coming soon.</p>
      <Link href="/profile" className="rounded-xl border border-white/20 px-4 py-2.5">
        View your profile
      </Link>
    </div>
  );
}
