import type { Metadata } from "next";
import GiftsOnly from "./gifts-only";

export const metadata: Metadata = { title: "Gift table preview", robots: { index: false } };

// Just the gift table, so changes to it can be checked without the whole party.
export default function GiftsPreviewPage() {
  return <GiftsOnly />;
}
