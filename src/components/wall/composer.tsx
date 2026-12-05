"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Backdrop } from "@/components/album-effects";
import { INKS, NOTE_EMOJIS, NOTE_LIMIT, PAPERS, THEMES, themeOf, type NoteStyle } from "@/lib/wall";
import { shrink } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import { FONTS } from "./fonts";
import Note from "./note";

const START: NoteStyle = { body: "", paper: PAPERS[0], ink: INKS[0], font: "hand" };

function Swatches({ label, colors, value, onPick }: { label: string; colors: string[]; value: string; onPick: (color: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-xs text-white/60">{label}</legend>
      <div className="grid grid-cols-8 gap-2 sm:flex sm:flex-wrap">
        {colors.map((color) => (
          <button key={color} type="button" aria-label={`${label} ${color}`} aria-pressed={value === color} onClick={() => onPick(color)} className="aspect-square w-full max-w-10 touch-manipulation rounded-full sm:w-9 border border-white/30 aria-pressed:ring-2 aria-pressed:ring-pink-300 aria-pressed:ring-offset-2 aria-pressed:ring-offset-[#1d0f3d]" style={{ background: color }} />
        ))}
      </div>
    </fieldset>
  );
}

// A miniature of each note, so people choose the object they'll get.
const tile = "flex min-w-0 rounded-lg p-0.5 text-left aria-pressed:ring-2 aria-pressed:ring-pink-300 [&>article]:min-h-16 [&>article]:w-full [&_.note-body]:text-[0.65rem] [&_.note-body]:font-semibold";

/** Dunes along the bottom of the screen for the western note. */
function Desert() {
  return (
    <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/3 w-full">
      <path d="M0 16q22-10 46 0t54-3v17H0Z" fill="#8a4b22" />
      <path d="M0 24q30-9 58 0t42-3v9H0Z" fill="#5b3014" />
    </svg>
  );
}

export default function Composer({ userId }: { userId: string }) {
  const router = useRouter();
  const [note, setNote] = useState(START);
  const [image, setImage] = useState<{ blob: Blob; url: string }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const backdrop = themeOf(note.theme)?.backdrop;
  const set = (change: Partial<NoteStyle>) => setNote((current) => ({ ...current, ...change }));

  // Frees the preview when the picture changes or the composer closes.
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);

  async function pickImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    try {
      const blob = await shrink(file);
      setImage({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setError("Couldn't read that picture. Try a JPG or PNG.");
    }
  }

  async function post(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!note.body.trim() && !image) return setError("Write something or add a picture.");
    setBusy(true);
    setError("");
    const supabase = createClient();
    const path = image ? `${userId}/${crypto.randomUUID()}.jpg` : null;
    let failed = false;
    if (image && path) {
      failed = Boolean((await supabase.storage.from("wall").upload(path, image.blob, { contentType: "image/jpeg" })).error);
    }
    if (!failed) {
      failed = Boolean((await supabase.from("wall_notes").insert({
        body: note.body.trim(), paper: note.paper, ink: note.ink, font: note.font, image_path: path,
        // Left out for plain notes, which then work without the themes migration.
        ...(note.theme && { theme: note.theme }),
      })).error);
      // Don't leave a picture behind with no note.
      if (failed && path) await supabase.storage.from("wall").remove([path]);
    }
    setBusy(false);
    if (failed) return setError("Couldn't pin your note. Try again.");
    // Next keeps this page around, so clear it for the next note.
    setNote(START);
    setImage(undefined);
    router.push("/wall");
  }

  return (
    // The backdrop stays put while the form scrolls over it.
    <div className="relative isolate h-full">
      {backdrop && <Backdrop key={note.theme} theme={backdrop} opacity={1} />}
      {note.theme === "vanish" && <Desert />}
    <div className={`h-full overflow-y-auto overscroll-contain pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] md:px-8 md:pt-8 ${backdrop ? "[text-shadow:0_1px_4px_rgba(0,0,0,.6)] [&_article]:[text-shadow:none]" : ""}`}>
      <form onSubmit={post} className="mx-auto flex max-w-3xl flex-col gap-3">
        <div className="flex items-center gap-2">
          <Link href="/wall" aria-label="Back to EN-board" className="flex size-11 items-center justify-center rounded-full text-2xl hover:bg-white/10">‹</Link>
          <h1 className="text-lg font-semibold">New note</h1>
        </div>

        {/* Phones stack these; desktop keeps the preview beside the choices. */}
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-8 landscape-phone:flex-row landscape-phone:items-start landscape-phone:gap-4">
          <div className="mx-auto w-[min(100%,15rem)] shrink-0 pt-3 md:sticky md:top-0 md:w-72 landscape-phone:sticky landscape-phone:top-0 landscape-phone:w-52">
            <Note note={{ ...note, body: note.body || (image ? "" : themeOf(note.theme)?.prompt ?? "Your note…") }} image={image?.url} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <textarea value={note.body} onChange={(e) => set({ body: e.target.value })} maxLength={NOTE_LIMIT} rows={3} aria-label="Note text" placeholder={themeOf(note.theme)?.prompt ?? "Write your note"} className="w-full resize-none rounded-lg border border-white/20 bg-black/20 px-3 py-2 text-base placeholder:text-sm placeholder:text-white/40 focus:border-pink-200 focus:outline-none" />

            <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] md:flex-wrap">
              {NOTE_EMOJIS.map((emoji) => (
                <button key={emoji} type="button" aria-label={`Add ${emoji}`} onClick={() => { if (note.body.length + emoji.length <= NOTE_LIMIT) set({ body: note.body + emoji }); }} className="size-11 shrink-0 touch-manipulation rounded-lg text-lg bg-white/[.06] hover:bg-white/15">{emoji}</button>
              ))}
            </div>

            <fieldset>
              <legend className="mb-1 text-xs text-white/60">Pick your note</legend>
              <div className="grid grid-cols-3 gap-x-2 gap-y-3 pt-2">
                <button type="button" aria-pressed={!note.theme} onClick={() => set({ theme: null, paper: START.paper, ink: START.ink, font: START.font })} className={tile}>
                  <Note note={{ ...START, body: "Plain" }} />
                </button>
                {THEMES.map(({ key, name, paper, ink, font }) => (
                  <button key={key} type="button" aria-pressed={note.theme === key} onClick={() => set({ theme: key, paper, ink, font })} className={tile}>
                    <Note note={{ theme: key, paper, ink, font: "clean", body: name }} sealed={key === "romance" ? name : undefined} />
                  </button>
                ))}
              </div>
            </fieldset>

            {!note.theme && (
              <>
            <fieldset>
              <legend className="mb-1 text-xs text-white/60">Font</legend>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(FONTS).map(([key, font]) => (
                  <button key={key} type="button" aria-pressed={note.font === key} onClick={() => set({ font: key })} className={`h-11 touch-manipulation rounded-lg border border-white/20 px-2.5 aria-pressed:border-pink-300 aria-pressed:bg-white/15 ${font.className}`}>{font.label}</button>
                ))}
              </div>
            </fieldset>

            <Swatches label="Note color" colors={PAPERS} value={note.paper} onPick={(paper) => set({ paper })} />
            <Swatches label="Text color" colors={INKS} value={note.ink} onPick={(ink) => set({ ink })} />
              </>
            )}

            <div className="flex gap-2">
              <label className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-sm focus-within:border-pink-200">
                📷 {image ? "Change picture" : "Add picture"}
                <input type="file" accept="image/*" onChange={pickImage} className="sr-only" />
              </label>
              {image && <button type="button" onClick={() => setImage(undefined)} className="h-11 px-3 text-sm text-white/70">Remove</button>}
            </div>
          </div>
        </div>

        {/* Stays within thumb reach while the choices scroll. */}
        <div className="sticky bottom-0 z-20 -mx-3 bg-gradient-to-t from-black/80 to-transparent px-3 pb-3 pt-4 md:mx-0 md:px-0 md:pb-8 landscape-phone:pb-1.5 landscape-phone:pt-2">
          {error && <p role="alert" className="mb-2 text-center text-sm text-pink-200">{error}</p>}
          <button type="submit" disabled={busy} className="h-12 w-full rounded-lg bg-gradient-to-r from-pink-500 to-violet-500 text-base font-medium disabled:opacity-60 landscape-phone:h-10">
            {busy ? "Pinning…" : "📌 Pin it"}
          </button>
        </div>
      </form>
    </div>
    </div>
  );
}
