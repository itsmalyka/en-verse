import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import Party from "./party";

export const metadata: Metadata = { title: "Party preview", robots: { index: false } };

// A mockup for us only. Anyone can open it in development; in production only
// the accounts listed in PARTY_PREVIEW_EMAILS can, and others get "not found".
export default function PartyPreviewPage() {
  return (
    <Suspense>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  if (process.env.NODE_ENV !== "development" && !(await isAllowed())) notFound();
  return <Party />;
}

async function isAllowed() {
  // Checked on every visit, never baked in at build time.
  await connection();
  // Comma-separated. Left unset, nobody gets in.
  const allowed = (process.env.PARTY_PREVIEW_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!allowed.length || !isSupabaseConfigured) return false;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims.email;
  return typeof email === "string" && allowed.includes(email.toLowerCase());
}
