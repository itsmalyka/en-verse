"use client";

import { useRouter } from "next/navigation";
import GiftTable from "../gifts";

export default function GiftsOnly() {
  const router = useRouter();
  return (
    <main className="relative h-dvh overflow-hidden bg-black">
      <GiftTable onClose={() => router.push("/party-preview")} />
    </main>
  );
}
