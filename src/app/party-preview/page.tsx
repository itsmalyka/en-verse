import type { Metadata } from "next";
import Party from "./party";

export const metadata: Metadata = { title: "Party preview", robots: { index: false } };

// A mockup page, open to anyone with the address. Nothing in the app links to it,
// and search engines are told to skip it.
export default function PartyPreviewPage() {
  return <Party />;
}
