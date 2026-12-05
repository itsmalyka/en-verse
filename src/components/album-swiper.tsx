"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import type { Album } from "@/lib/albums";

// How far a card has to be dragged before letting go counts as a swipe.
const THRESHOLD = 80;

/** A deck of albums: swipe right to add one to your favorites, left to pass. */
export default function AlbumSwiper({ albums, selected, onChange }: { albums: Album[]; selected: string[]; onChange: (albums: string[]) => void }) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [leaving, setLeaving] = useState(0); // -1 left, 1 right, 0 staying
  const start = useRef<number | null>(null);
  const current = albums[index];
  const album = current?.name;

  function decide(direction: 1 | -1) {
    if (leaving || !album) return;
    const rest = selected.filter((a) => a !== album);
    onChange(direction === 1 ? [...rest, album] : rest);
    setLeaving(direction);
    // Let the card fly off before showing the next one.
    setTimeout(() => {
      setIndex((i) => i + 1);
      setLeaving(0);
      setDrag(0);
    }, 250);
  }

  function down(event: PointerEvent<HTMLDivElement>) {
    if (leaving) return;
    start.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent) {
    if (start.current !== null) setDrag(event.clientX - start.current);
  }
  function up() {
    if (start.current === null) return;
    start.current = null;
    if (Math.abs(drag) > THRESHOLD) decide(drag > 0 ? 1 : -1);
    else setDrag(0);
  }

  const offset = leaving ? leaving * 400 : drag;

  return (
    // data-no-swipe stops these gestures from also changing the welcome step.
    <div data-no-swipe className="flex flex-col items-center gap-3">
      <p aria-live="polite" className="text-center text-[0.95rem] text-white/85">
        {album ? "Swipe right to love it, left to pass." : "That's every album!"}
        <span className="block text-sm text-amber-200">♥ {selected.length} in your favs</span>
      </p>

      <div className="relative aspect-[4/5] w-[min(75%,30dvh)]">
        {album ? (
          <>
            {index + 1 < albums.length && <Cover album={albums[index + 1]} className="scale-95 opacity-50" />}
            <div
              key={album}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => { start.current = null; setDrag(0); }}
              className={`absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing ${start.current === null ? "transition duration-250" : ""}`}
              style={{ transform: `translateX(${offset}px) rotate(${offset / 18}deg)`, opacity: leaving ? 0 : 1 }}
            >
              <Cover album={current} />
              <span aria-hidden className="absolute left-3 top-3 -rotate-12 rounded-lg border-2 border-emerald-300 bg-black/60 px-2 py-1 font-bold text-emerald-300" style={{ opacity: Math.max(0, offset / THRESHOLD) }}>
                LOVE ♥
              </span>
              <span aria-hidden className="absolute right-3 top-3 rotate-12 rounded-lg border-2 border-rose-300 bg-black/60 px-2 py-1 font-bold text-rose-300" style={{ opacity: Math.max(0, -offset / THRESHOLD) }}>
                PASS
              </span>
              {selected.includes(album) && !leaving && (
                <span className="absolute -right-2 -top-2 flex size-8 items-center justify-center rounded-full bg-pink-500 shadow-lg">♥</span>
              )}
            </div>
          </>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 rounded-3xl border border-white/15 bg-white/[.05] p-3 text-center">
            <p className="max-h-full overflow-y-auto text-sm text-white/80">{selected.join(" · ") || "No favorites yet."}</p>
            <button type="button" onClick={() => setIndex(0)} className="min-h-11 shrink-0 rounded-full border border-white/25 px-4">
              ↺ Swipe again
            </button>
          </div>
        )}
      </div>

      {album && (
        <div className="flex items-center gap-5">
          <button type="button" aria-label={`Pass on ${album}`} onClick={() => decide(-1)} className="size-14 rounded-full border border-white/25 bg-white/[.06] text-2xl text-rose-300 active:scale-90">
            ✕
          </button>
          <button type="button" aria-label="Previous album" disabled={index === 0} onClick={() => setIndex(index - 1)} className="size-11 rounded-full border border-white/25 text-lg disabled:opacity-30">
            ↺
          </button>
          <button type="button" aria-label={`Add ${album} to favorites`} onClick={() => decide(1)} className="size-14 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 text-2xl active:scale-90">
            ♥
          </button>
        </div>
      )}
    </div>
  );
}

function Cover({ album: { name, cover }, className = "" }: { album: Album; className?: string }) {
  return (
    <span className={`absolute inset-0 flex flex-col overflow-hidden rounded-3xl border border-white/25 bg-[#1d0f3d] shadow-xl ${className}`}>
      <span className="relative block flex-1">
        {cover ? (
          <Image src={`/assets/albums/${cover}`} alt="" fill loading="eager" draggable={false} sizes="260px" className="object-cover" />
        ) : (
          <span aria-hidden className="flex size-full items-center justify-center bg-gradient-to-br from-indigo-900 via-violet-800 to-pink-700 p-3 text-center text-xl font-semibold uppercase tracking-widest">
            {name}
          </span>
        )}
      </span>
      <span className="block px-2 py-2 text-center font-semibold">{name}</span>
    </span>
  );
}
