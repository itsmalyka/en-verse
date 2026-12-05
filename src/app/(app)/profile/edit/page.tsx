import type { Metadata } from "next";
import { Suspense } from "react";
import ProfileEditor from "@/components/profile-editor";
import { getAlbums } from "@/lib/albums";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Edit profile · EN-verse" };

export default function EditProfilePage() {
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-4 pt-[max(1rem,env(safe-area-inset-top))] md:px-8">
      <Suspense fallback={<p>Opening your profile…</p>}>
        <Edit />
      </Suspense>
    </div>
  );
}

async function Edit() {
  const [{ userId, profile }, albums] = await Promise.all([requireProfile(), getAlbums()]);
  // The key starts the form over when the saved profile changes elsewhere.
  return <ProfileEditor key={JSON.stringify(profile)} userId={userId} initial={profile} albums={albums} />;
}
