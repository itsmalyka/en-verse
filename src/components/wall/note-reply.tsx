"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { WallNote } from "@/lib/wall";
import { createClient } from "@/lib/supabase/client";

/** Sends a message about a note to its author, in your chat with them. */
export default function NoteReply({ note }: { note: WallNote }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [chatId, setChatId] = useState("");
  const [error, setError] = useState("");

  async function send(event: FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const chat = await supabase.rpc("start_direct_chat", { other: note.author_id });
    const failed = chat.error || (await supabase.from("messages").insert({ chat_id: chat.data, body, note_id: note.id })).error;
    setBusy(false);
    if (failed) return setError("Couldn't send your reply. Try again.");
    setText("");
    setChatId(chat.data);
  }

  return (
    <div className="mt-3 px-3 text-white">
      <form onSubmit={send} className="flex gap-2">
        <input value={text} onChange={(e) => { setText(e.target.value); setChatId(""); }} maxLength={2000} aria-label={`Reply to @${note.profiles.username}`} placeholder={`Reply to @${note.profiles.username}`} autoComplete="off" enterKeyHint="send" className="h-11 min-w-0 flex-1 rounded-full border border-white/30 bg-black/50 px-4 text-base placeholder:text-sm placeholder:text-white/60 focus:border-pink-200 focus:outline-none" />
        <button type="submit" disabled={busy || !text.trim()} aria-label="Send reply" className="size-11 shrink-0 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 disabled:opacity-50">➤</button>
      </form>
      {chatId && <p role="status" className="pt-2 text-center text-sm">Sent ✓ <Link href={`/chats/${chatId}`} className="underline">Open chat</Link></p>}
      {error && <p role="alert" className="pt-2 text-center text-sm text-pink-200">{error}</p>}
    </div>
  );
}
