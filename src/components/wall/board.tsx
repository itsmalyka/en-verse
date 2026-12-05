"use client";

import { useCallback, useEffect, useState } from "react";
import Avatar from "@/components/avatar";
import { PERSON_COLUMNS } from "@/lib/chat";
import { wallImageUrl, type WallNote } from "@/lib/wall";
import { createClient } from "@/lib/supabase/client";
import Composer from "./composer";
import Note from "./note";

const PAGE = 40;
const TILTS = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "rotate-0"];

export default function Board({ userId }: { userId: string }) {
  const [notes, setNotes] = useState<WallNote[] | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("wall_notes")
      .select(`*, profiles(${PERSON_COLUMNS})`)
      .order("id", { ascending: false })
      .limit(limit);
    if (error) return setError("Couldn't load the wall.");
    setError("");
    setNotes(data as unknown as WallNote[]);
  }, [limit]);

  useEffect(() => {
    const supabase = createClient();
    let closed = false;
    const channel = supabase.channel(`wall-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "wall_notes" }, load);
    supabase.realtime.setAuth().then(() => {
      if (!closed) channel.subscribe();
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request returns
    load();
    return () => {
      closed = true;
      supabase.removeChannel(channel);
    };
  }, [load]);

  async function takeDown(note: WallNote) {
    if (!window.confirm("Take this note down?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("wall_notes").delete().eq("id", note.id);
    if (error) return setError("Couldn't take that note down.");
    if (note.image_path) await supabase.storage.from("wall").remove([note.image_path]);
    load();
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-2 p-3">
        <h1 className="text-lg font-semibold">Photo wall</h1>
        <button type="button" onClick={() => setWriting(true)} className="h-9 rounded-lg bg-gradient-to-r from-pink-500 to-violet-500 px-3 text-sm font-medium">+ New note</button>
      </header>
      {error && <p role="alert" className="px-3 pb-2 text-sm text-pink-200">{error}</p>}

      {/* The whiteboard. */}
      <div className="mx-2 mb-2 min-h-0 flex-1 overflow-y-auto rounded-xl border-4 border-slate-300 bg-slate-50 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] bg-[size:18px_18px] p-3">
        {notes && !notes.length && <p className="py-10 text-center text-sm text-slate-500">The wall is empty. Pin the first note!</p>}
        {!notes && !error && <p className="py-10 text-center text-sm text-slate-500">Loading the wall…</p>}
        <ul className="grid grid-cols-2 items-start gap-x-3 gap-y-5 pt-1 md:grid-cols-3 xl:grid-cols-5">
          {notes?.map((note) => (
            <li key={note.id} className={`min-w-0 ${TILTS[note.id % TILTS.length]}`}>
              <Note note={note} image={note.image_path ? wallImageUrl(note.image_path) : undefined}>
                <footer className="mt-2 flex items-center gap-1.5 text-[0.7rem]">
                  <Avatar avatar={note.profiles.avatar} accessory={note.profiles.accessory} color={note.profiles.color} className="size-5" />
                  <span className="min-w-0 flex-1 truncate opacity-75">@{note.profiles.username}</span>
                  {note.author_id === userId && (
                    <button type="button" aria-label="Take down note" onClick={() => takeDown(note)} className="size-6 shrink-0 rounded-full hover:bg-black/10">✕</button>
                  )}
                </footer>
              </Note>
            </li>
          ))}
        </ul>
        {notes?.length === limit && (
          <button type="button" onClick={() => setLimit(limit + PAGE)} className="mx-auto mt-4 block h-9 rounded-lg border border-slate-300 bg-white px-4 text-sm text-slate-700">Older notes</button>
        )}
      </div>

      {writing && <Composer userId={userId} onClose={() => setWriting(false)} onPosted={() => { setWriting(false); load(); }} />}
    </div>
  );
}
