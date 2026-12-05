import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import ProfileCard from "@/components/profile-card";
import { requireProfile } from "@/lib/session";
import PhotoEditor from "./photo-editor";

export const metadata: Metadata = { title: "Your profile · EN-verse" };

export default async function ProfilePage() {
  const { userId, profile } = await requireProfile();

  return (
    <div className="h-full overflow-y-auto p-4 md:p-8">
      <div className="mx-auto flex max-w-md flex-col gap-3">
        <h1 className="text-2xl font-semibold">Your profile</h1>
        <ProfileCard profile={profile} />
        <PhotoEditor profile={profile} userId={userId} />
        <Link href="/profile/edit" className="rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 px-4 py-3 text-center font-medium">
          Edit profile
        </Link>
        <form action={signOut}>
          <button type="submit" className="min-h-11 w-full text-sm text-white/70 underline underline-offset-4">Sign out</button>
        </form>
      </div>
    </div>
  );
}
