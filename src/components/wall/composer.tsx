"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { INKS, NOTE_EMOJIS, NOTE_LIMIT, PAPERS, type NoteStyle } from "@/lib/wall";
import { createClient } from "@/lib/supabase/client";
import { FONTS } from "./fonts";
import Note from "./note";

const START: NoteStyle = { body: "", paper: PAPERS[0], ink: INKS[0], font: "hand" };

// Phone photos are huge, so they're shrunk before uploading.
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  // JPEG has no transparency; without this, see-through areas turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image"))), "image/jpeg", 0.82),
  );
}

function Swatches({ label, colors, value, onPick }: { label: string; colors: string[]; value: string; onPick: (color: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-xs text-white/60">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((color) => (
          <button key={color} type="button" aria-label={`${label} ${color}`} aria-pressed={value === color} onClick={() => onPick(color)} className="size-7 rounded-full border border-white/30 aria-pressed:ring-2 aria-pressed:ring-pink-300 aria-pressed:ring-offset-2 aria-pressed:ring-offset-[#1d0f3d]" style={{ background: color }} />
        ))}
      </div>
    </fieldset>
  );
}

export default function Composer({ userId, onClose, onPosted }: { userId: string; onClose: () => void; onPosted: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState(START);
  const [image, setImage] = useState<{ blob: Blob; url: string }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (change: Partial<NoteStyle>) => setNote((current) => ({ ...current, ...change }));

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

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
      failed = Boolean((await supabase.from("wall_notes").insert({ ...note, body: note.body.trim(), image_path: path })).error);
      // Don't leave a picture behind with no note.
      if (failed && path) await supabase.storage.from("wall").remove([path]);
    }
    setBusy(false);
    if (failed) return setError("Couldn't pin your note. Try again.");
    onPosted();
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-label="New note" className="m-auto max-h-[92dvh] w-[min(94vw,24rem)] overflow-y-auto rounded-2xl border border-white/15 bg-[#1d0f3d] p-3 text-white backdrop:bg-black/60">
      <form onSubmit={post} className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">New note</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="size-8 rounded-full text-white/70 hover:bg-white/10">✕</button>
        </div>

        <div className="mx-auto w-44 pt-1.5">
          <Note note={{ ...note, body: note.body || (image ? "" : "Your note…") }} image={image?.url} />
        </div>

        <textarea value={note.body} onChange={(e) => set({ body: e.target.value })} maxLength={NOTE_LIMIT} rows={3} aria-label="Note text" placeholder="Write your note" className="w-full resize-none rounded-lg border border-white/20 bg-white/[.06] px-3 py-2 text-base placeholder:text-sm placeholder:text-white/40 focus:border-pink-200 focus:outline-none" />

        <div className="flex flex-wrap gap-1">
          {NOTE_EMOJIS.map((emoji) => (
            <button key={emoji} type="button" aria-label={`Add ${emoji}`} onClick={() => { if (note.body.length + emoji.length <= NOTE_LIMIT) set({ body: note.body + emoji }); }} className="size-8 rounded-lg bg-white/[.06] hover:bg-white/15">{emoji}</button>
          ))}
        </div>

        <fieldset>
          <legend className="mb-1 text-xs text-white/60">Font</legend>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(FONTS).map(([key, font]) => (
              <button key={key} type="button" aria-pressed={note.font === key} onClick={() => set({ font: key })} className={`h-8 rounded-lg border border-white/20 px-2.5 aria-pressed:border-pink-300 aria-pressed:bg-white/15 ${font.className}`}>{font.label}</button>
            ))}
          </div>
        </fieldset>

        <Swatches label="Note color" colors={PAPERS} value={note.paper} onPick={(paper) => set({ paper })} />
        <Swatches label="Text color" colors={INKS} value={note.ink} onPick={(ink) => set({ ink })} />

        <div className="flex gap-2">
          <label className="flex h-9 flex-1 cursor-pointer items-center justify-center rounded-lg border border-white/20 text-sm focus-within:border-pink-200">
            📷 {image ? "Change picture" : "Add picture"}
            <input type="file" accept="image/*" onChange={pickImage} className="sr-only" />
          </label>
          {image && <button type="button" onClick={() => setImage(undefined)} className="h-9 px-2 text-sm text-white/70">Remove</button>}
        </div>

        {error && <p role="alert" className="text-sm text-pink-200">{error}</p>}
        <button type="submit" disabled={busy} className="h-10 rounded-lg bg-gradient-to-r from-pink-500 to-violet-500 text-sm font-medium disabled:opacity-60">
          {busy ? "Pinning…" : "📌 Pin it"}
        </button>
      </form>
    </dialog>
  );
}
