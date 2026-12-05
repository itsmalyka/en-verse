"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** The back button above a profile, and "Message" below someone else's. */
export default function ProfileActions({ id, mine, children }: { id: string; mine: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function message() {
    setBusy(true);
    setError("");
    const { data, error } = await createClient().rpc("start_direct_chat", { other: id });
    setBusy(false);
    if (error) return setError("Couldn't open that chat. Try again.");
    router.push(`/chats/${data}`);
  }

  // A shared link can be the first page, with nothing to go back to.
  const back = () => (window.history.length > 1 ? router.back() : router.push("/home"));

  return (
    <>
      <button type="button" onClick={back} className="min-h-11 self-start pr-3 text-sm text-white/80">‹ Back</button>
      {children}
      {!mine && (
        <button type="button" onClick={message} disabled={busy} className="min-h-12 rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 px-4 font-medium disabled:opacity-60">
          {busy ? "Opening chat…" : "💬 Message"}
        </button>
      )}
      {error && <p role="alert" className="text-center text-sm text-pink-200">{error}</p>}
    </>
  );
}
