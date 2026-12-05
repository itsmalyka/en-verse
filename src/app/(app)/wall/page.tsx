import type { Metadata } from "next";
import Board from "@/components/wall/board";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Photo wall · EN-verse" };

export default async function WallPage() {
  const { userId } = await requireProfile();
  return <Board userId={userId} />;
}
