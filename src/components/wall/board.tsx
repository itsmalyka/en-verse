"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Avatar from "@/components/avatar";
import { PERSON_COLUMNS } from "@/lib/chat";
import { THEMES, themeOf, wallImageUrl, type WallNote } from "@/lib/wall";
import { createClient } from "@/lib/supabase/client";
import Note from "./note";
import NoteReply from "./note-reply";

const PAGE = 40;
const TILTS = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "rotate-0"];

export default function Board({ userId }: { userId: string }) {
  const [notes, setNotes] = useState<WallNote[] | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [reactions, setReactions] = useState<{ note_id: number; user_id: string }[]>([]);
  const [opened, setOpened] = useState<{ note: WallNote; flip: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    let query = supabase.from("wall_notes").select(`*, profiles!wall_notes_author_id_fkey(${PERSON_COLUMNS})`);
    if (filter) query = query.eq("theme", filter);
    const { data, error } = await query.order("id", { ascending: false }).limit(limit);
    if (error) return setError("Couldn't load the EN-board.");
    setError("");
    setNotes(data as unknown as WallNote[]);
    // Fetched separately, so the board still loads if reactions can't.
    const reacted = await supabase.from("wall_reactions").select("note_id, user_id").in("note_id", data.map((note) => note.id));
    setReactions(reacted.data ?? []);
  }, [limit, filter]);

  useEffect(() => {
    const supabase = createClient();
    let closed = false;
    const channel = supabase.channel(`wall-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "wall_notes" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "wall_reactions" }, load);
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
    dialog.current?.close();
    const supabase = createClient();
    const { error } = await supabase.from("wall_notes").delete().eq("id", note.id);
    if (error) return setError("Couldn't take that note down.");
    if (note.image_path) await supabase.storage.from("wall").remove([note.image_path]);
    load();
  }

  useEffect(() => {
    if (opened) dialog.current?.showModal();
  }, [opened]);

  async function react(note: WallNote, mine: boolean) {
    const table = createClient().from("wall_reactions");
    const { error } = mine
      ? await table.delete().eq("note_id", note.id).eq("user_id", userId)
      : await table.insert({ note_id: note.id });
    if (error) return setError("Couldn't save your reaction.");
    load();
  }

  const reactionButton = (note: WallNote) => {
    const theme = themeOf(note.theme);
    if (!theme) return null;
    const all = reactions.filter((r) => r.note_id === note.id);
    const mine = all.some((r) => r.user_id === userId);
    return (
      <button type="button" aria-pressed={mine} aria-label={`React ${theme.reaction}, ${all.length} so far`} onClick={() => react(note, mine)} className="relative z-10 flex h-9 min-w-9 touch-manipulation shrink-0 items-center justify-center gap-0.5 rounded-full px-1.5 aria-pressed:bg-black/25 aria-pressed:ring-1 aria-pressed:ring-current">
        {theme.reaction}{all.length > 0 && <span>{all.length}</span>}
      </button>
    );
  };

  const byline = (note: WallNote) => (
    <Link href={`/u/${note.profiles.username}`} aria-label={`View @${note.profiles.username}'s profile`} onClick={() => dialog.current?.close()} className="relative z-10 flex min-h-9 min-w-0 flex-1 touch-manipulation items-center gap-1.5 text-left">
      <Avatar avatar={note.profiles.avatar} accessory={note.profiles.accessory} color={note.profiles.color} className="size-5" />
      <span className="min-w-0 truncate underline-offset-2 opacity-75 hover:underline">@{note.profiles.username}</span>
    </Link>
  );

  return (
    <div className="flex h-full flex-col pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]">
      <header className="flex items-center justify-between gap-2 px-3 py-2 md:py-3 landscape-phone:py-1">
        <h1 className="text-lg font-semibold">EN-board</h1>
        <Link href="/wall/new" className="flex h-11 shrink-0 items-center rounded-lg bg-gradient-to-r from-pink-500 to-violet-500 px-3 text-sm font-medium">+ New note</Link>
      </header>
      {error && <p role="alert" className="px-3 pb-2 text-sm text-pink-200">{error}</p>}

      <div role="group" aria-label="Show one album's notes" className="flex shrink-0 gap-1.5 overflow-x-auto px-3 pb-2 [scrollbar-width:none] landscape-phone:pb-1">
        {[{ key: "", name: "All", reaction: "✦" }, ...THEMES].map(({ key, name, reaction }) => (
          <button key={key} type="button" aria-label={name} title={name} aria-pressed={filter === key} onClick={() => { setFilter(key); setNotes(null); }} className="flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-full border border-white/20 bg-black/20 aria-pressed:border-pink-300 aria-pressed:bg-white/20">
            {reaction}
          </button>
        ))}
      </div>

      {/* The whiteboard. */}
      <div className="mx-1.5 mb-1.5 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain rounded-xl border-2 border-slate-300 bg-slate-50 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] bg-[size:18px_18px] px-2.5 py-3 sm:mx-2 sm:mb-2 sm:border-4 sm:px-3">
        {notes && !notes.length && <p className="py-10 text-center text-sm text-slate-500">{filter ? `No ${themeOf(filter)?.name} notes yet.` : "The EN-board is empty. Pin the first note!"}</p>}
        {!notes && !error && <p className="py-10 text-center text-sm text-slate-500">Loading the EN-board…</p>}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] items-start gap-x-2.5 gap-y-5 pt-1 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] sm:gap-x-3">
          {notes?.map((note) => (
            <li key={note.id} className={`note-drop min-w-0 ${TILTS[note.id % TILTS.length]}`}>
              <Note note={note} image={note.image_path ? wallImageUrl(note.image_path) : undefined} sealed="Tap to open">
                {/* Covers the note, under the footer buttons. */}
                <button type="button" aria-label={`Open note by @${note.profiles.username}`} onClick={() => setOpened({ note, flip: Math.random() < 0.5 ? "STAY" : "RUN" })} className="absolute inset-0" />
                <footer className="mt-2 flex items-center gap-1 text-[0.7rem] sm:gap-1.5">
                  {byline(note)}
                  {reactionButton(note)}
                  {note.author_id === userId && (
                    <button type="button" aria-label="Take down note" onClick={() => takeDown(note)} className="relative z-10 hidden size-9 shrink-0 rounded-full hover:bg-black/10 sm:block">✕</button>
                  )}
                </footer>
              </Note>
            </li>
          ))}
        </ul>
        {notes?.length === limit && (
          <button type="button" onClick={() => setLimit(limit + PAGE)} className="mx-auto mt-4 block h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm text-slate-700">Older notes</button>
        )}
      </div>

      {opened && (
        // Tapping outside the note, or Escape, closes it.
        <dialog ref={dialog} aria-label="Note" onClose={() => setOpened(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="m-auto max-h-[94dvh] w-[min(94vw,24rem)] overflow-y-auto overscroll-contain bg-transparent p-0 backdrop:bg-black/75">
          <div className="px-3 pt-4 [&_.note-image]:max-h-[45dvh] [&_.note-body]:text-xl [&_.note-body]:leading-snug">
            <Note note={opened.note} image={opened.note.image_path ? wallImageUrl(opened.note.image_path) : undefined} open flip={opened.flip}>
              <footer className="mt-3 flex items-center gap-2 text-xs">
                {byline(opened.note)}
                {reactionButton(opened.note)}
              </footer>
            </Note>
          </div>
          {opened.note.author_id !== userId && <NoteReply key={opened.note.id} note={opened.note} />}
          <div className="mt-4 flex items-center justify-center gap-3">
            {opened.note.author_id === userId && (
              <button type="button" onClick={() => takeDown(opened.note)} className="h-11 rounded-full border border-white/30 bg-black/50 px-4 text-sm text-white">Take down</button>
            )}
            <button type="button" onClick={() => dialog.current?.close()} className="flex size-11 items-center justify-center rounded-full border border-white/30 bg-black/50 text-white" aria-label="Close note">✕</button>
          </div>
        </dialog>
      )}
    </div>
  );
}
