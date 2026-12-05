"use client";

import { useEffect, useState } from "react";
import { themeOf, wallImageUrl, type WallNote } from "@/lib/wall";
import { createClient } from "@/lib/supabase/client";

/** The EN-board note a message is replying to. */
export default function NoteQuote({ noteId, userId, onLoad }: { noteId: number; userId: string; onLoad: () => void }) {
  const [note, setNote] = useState<WallNote | null>();

  useEffect(() => {
    let stale = false;
    createClient().from("wall_notes").select("*, profiles(username)").eq("id", noteId).maybeSingle().then(({ data }) => {
      if (!stale) setNote(data as unknown as WallNote | null);
    });
    return () => { stale = true; };
  }, [noteId]);

  // Keeps the newest message in view once the note takes up its space.
  useEffect(() => {
    if (note) onLoad();
  }, [note]); // eslint-disable-line react-hooks/exhaustive-deps -- only when the note arrives

  if (!note) return <p className="mb-0.5 text-xs text-white/60">📌 {note === null ? "This note was taken down." : "Loading note…"}</p>;
  const theme = themeOf(note.theme);

  return (
    <figure className="mb-0.5 w-fit max-w-[80%]">
      <figcaption className="px-1 text-[0.65rem] text-white/60">📌 {note.author_id === userId ? "Your note" : `@${note.profiles.username}'s note`}</figcaption>
      <div className="flex items-center gap-2 rounded-lg p-2 text-xs" style={{ background: theme?.paper ?? note.paper, color: theme?.ink ?? note.ink }}>
        {/* A plain img: uploads are already resized. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {note.image_path && <img src={wallImageUrl(note.image_path)} alt="Picture on the note" onLoad={onLoad} className="size-10 shrink-0 rounded object-cover" />}
        {note.body && <p className="line-clamp-3 min-w-0 whitespace-pre-wrap break-words">{note.body}</p>}
      </div>
    </figure>
  );
}
