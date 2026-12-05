import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Party from "./party";

export const metadata: Metadata = { title: "Party preview", robots: { index: false } };

// A mockup for us only: the deployed app answers with a 404.
export default function PartyPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Party />;
}
