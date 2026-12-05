import type { Metadata } from "next";
import Composer from "@/components/wall/composer";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "New note · EN-verse" };

export default async function NewNotePage() {
  const { userId } = await requireProfile();
  return <Composer userId={userId} />;
}
