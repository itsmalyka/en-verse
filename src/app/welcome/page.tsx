import type { Metadata } from "next";
import { Suspense } from "react";
import Screen from "@/components/screen";
import { getAlbums } from "@/lib/albums";
import { requireProfile } from "@/lib/session";
import WelcomeSteps from "./welcome-steps";

export const metadata: Metadata = { title: "Welcome · EN-verse" };

export default function WelcomePage() {
  return (
    <Screen>
      <Suspense fallback={<p>One moment…</p>}>
        <Welcome />
      </Suspense>
    </Screen>
  );
}

// Also used to edit a finished profile, so it never redirects away.
async function Welcome() {
  const { userId, profile, onboarded, savedStep } = await requireProfile();
  const albums = await getAlbums();
  // Unfinished profiles resume where they stopped; edits start at the beginning.
  return <WelcomeSteps albums={albums} userId={userId} initial={profile} startStep={onboarded ? 0 : savedStep} />;
}
