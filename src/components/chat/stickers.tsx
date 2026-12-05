"use client";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const SIZE = 512;
const SHAPES = [["square", "Rounded"], ["circle", "Circle"], ["full", "Original"]];

// Favourites live in a subfolder, so a sticker is in one place or the other.
const FAVOURITES = "favourites";

/** Adds a sticker to the collection. Named by its contents, so saving it again doesn't duplicate it. */
export async function saveSticker(userId: string, blob: Blob, favourite = false) {
  const bucket = createClient().storage.from("stickers");
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const name = `${hex}.${blob.type === "image/webp" ? "webp" : "png"}`;
  const plain = `${userId}/${name}`;
  const starred = `${userId}/${FAVOURITES}/${name}`;
  if (!favourite && (await bucket.exists(starred)).data) return true;
  const { error } = await bucket.upload(favourite ? starred : plain, blob, { contentType: blob.type, upsert: true });
  if (!error && favourite) await bucket.remove([plain]);
  return !error;
}

// Draws a photo as a sticker: cut to a shape, with optional outlined text.
async function draw(file: File, shape: string, text: string) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d")!;
  context.save();
  if (shape !== "full") {
    context.beginPath();
    if (shape === "circle") context.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2);
    else context.roundRect(0, 0, SIZE, SIZE, 72);
    context.clip();
  }
  // Shapes are filled edge to edge; "Original" keeps the whole picture.
  const scale = (shape === "full" ? Math.min : Math.max)(SIZE / bitmap.width, SIZE / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  context.drawImage(bitmap, (SIZE - width) / 2, (SIZE - height) / 2, width, height);
  context.restore();
  bitmap.close();
  if (text) {
    context.font = "900 64px system-ui, sans-serif";
    context.textAlign = "center";
    context.lineJoin = "round";
    context.lineWidth = 14;
    context.strokeStyle = "#14082e";
    context.fillStyle = "#fff";
    context.strokeText(text, SIZE / 2, SIZE - 48, SIZE - 40);
    context.fillText(text, SIZE / 2, SIZE - 48, SIZE - 40);
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image"))), "image/webp", 0.85),
  );
}

type Sticker = { path: string; url: string; favourite: boolean };

export default function Stickers({ userId, onSend }: { userId: string; onSend: (blob: Blob) => void }) {
  const [stickers, setStickers] = useState<Sticker[]>();
  const [file, setFile] = useState<File>();
  const [shape, setShape] = useState("square");
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<{ blob: Blob; url: string }>();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const bucket = createClient().storage.from("stickers");
    const folders = [`${userId}/${FAVOURITES}`, userId];
    const lists = await Promise.all(folders.map((folder) => bucket.list(folder, { limit: 100, sortBy: { column: "created_at", order: "desc" } })));
    if (lists.some((list) => list.error)) return setError("Couldn't load your stickers.");
    // Entries without an id are folders.
    const paths = lists.flatMap((list, i) => (list.data ?? []).filter((f) => f.id).map((f) => `${folders[i]}/${f.name}`));
    const { data } = paths.length ? await bucket.createSignedUrls(paths, 60 * 60) : { data: [] };
    setStickers((data ?? []).flatMap((s) => (s.path && s.signedUrl ? [{ path: s.path, url: s.signedUrl, favourite: s.path.startsWith(`${folders[0]}/`) }] : [])));
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request returns
    load();
  }, [load]);

  useEffect(() => {
    if (!file) return;
    let stale = false;
    draw(file, shape, text.trim()).then(
      (blob) => { if (!stale) setPreview({ blob, url: URL.createObjectURL(blob) }); },
      () => { if (!stale) setError("Couldn't read that picture."); },
    );
    return () => { stale = true; };
  }, [file, shape, text]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  function pick(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0]);
    event.target.value = "";
    setText("");
    setError("");
  }

  function close() {
    setFile(undefined);
    setPreview(undefined);
  }

  async function save() {
    if (!preview) return;
    if (!(await saveSticker(userId, preview.blob))) return setError("Couldn't save that sticker.");
    close();
    load();
  }

  async function choose(sticker: Sticker) {
    const bucket = createClient().storage.from("stickers");
    if (removing) {
      await bucket.remove([sticker.path]);
      return load();
    }
    const { data } = await bucket.download(sticker.path);
    if (data) onSend(data);
    else setError("Couldn't send that sticker.");
  }

  async function star(sticker: Sticker) {
    const name = sticker.path.split("/").pop()!;
    const to = sticker.favourite ? `${userId}/${name}` : `${userId}/${FAVOURITES}/${name}`;
    const { error } = await createClient().storage.from("stickers").move(sticker.path, to);
    setError(error ? "Couldn't update your favourites." : "");
    load();
  }

  if (file) {
    return (
      <div className="flex flex-col items-center gap-2 p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview && <img src={preview.url} alt="Sticker preview" className="size-28 object-contain" />}
        <div className="flex gap-1">
          {SHAPES.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={shape === key} onClick={() => setShape(key)} className="h-7 rounded-md border border-white/20 px-2 text-xs aria-pressed:border-pink-300 aria-pressed:bg-white/15">{label}</button>
          ))}
        </div>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={20} aria-label="Sticker text" placeholder="Add text (optional)" className="h-9 w-full max-w-60 rounded-lg border border-white/20 bg-white/[.06] px-3 text-base placeholder:text-sm" />
        {error && <p role="alert" className="text-sm text-pink-200">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={close} className="h-9 px-3 text-sm text-white/70">Cancel</button>
          <button type="button" onClick={save} disabled={!preview} className="h-9 rounded-lg bg-gradient-to-r from-pink-500 to-violet-500 px-3 text-sm font-medium disabled:opacity-60">Save sticker</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-2">
      {error && <p role="alert" className="pb-1 text-sm text-pink-200">{error}</p>}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/30 text-xs focus-within:border-pink-200">
          <span aria-hidden className="text-xl">＋</span>Create
          <input type="file" accept="image/*" onChange={pick} className="sr-only" />
        </label>
        {stickers?.map((sticker) => (
          <div key={sticker.path} className="relative aspect-square">
            <button type="button" aria-label={removing ? "Delete sticker" : "Send sticker"} onClick={() => choose(sticker)} className="size-full rounded-xl hover:bg-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sticker.url} alt="" className="size-full object-contain" />
              {removing && <span aria-hidden className="absolute right-0 top-0 rounded-full bg-pink-500 px-1 text-xs">✕</span>}
            </button>
            {!removing && (
              <button type="button" aria-label="Favourite" aria-pressed={sticker.favourite} onClick={() => star(sticker)} className="absolute right-0 top-0 size-6 rounded-full bg-black/50 text-sm leading-none text-white/80 aria-pressed:text-yellow-300">{sticker.favourite ? "★" : "☆"}</button>
            )}
          </div>
        ))}
      </div>
      {Boolean(stickers?.length) && (
        <button type="button" aria-pressed={removing} onClick={() => setRemoving(!removing)} className="mt-1 text-xs text-white/70 underline">{removing ? "Done" : "Delete stickers"}</button>
      )}
    </div>
  );
}
