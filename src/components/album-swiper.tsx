"use client";

import Image from "next/image";
import { useCallback, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { themeFor } from "@/lib/album-themes";
import type { Album } from "@/lib/albums";
import { Backdrop, Burst } from "./album-effects";

// How far a card has to be dragged before letting go counts as a swipe.
const THRESHOLD = 80;
// How many covers the favorites stack shows.
const SHELF = 5;

/** A gradient blended from the colors of the given albums. */
const eraMix = (names: string[]) =>
  names.length ? `linear-gradient(145deg, ${names.flatMap((name) => themeFor(name).colors).join(", ")})` : "rgba(255,255,255,.05)";

/** A deck of albums: swipe right to add one to your favorites, left to pass. */
export default function AlbumSwiper({ albums, selected, onChange }: { albums: Album[]; selected: string[]; onChange: (albums: string[]) => void }) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [leaving, setLeaving] = useState(0); // -1 left, 1 right, 0 staying
  const [burst, setBurst] = useState<{ album: string; id: number } | null>(null);
  // The screen behind the swiper, where the album's backdrop goes.
  const [screen, setScreen] = useState<Element | null>(null);
  const root = useCallback((node: HTMLDivElement | null) => setScreen(node?.closest("[data-backdrop], main") ?? null), []);
  const start = useRef<number | null>(null);

  const current = albums[index];
  const album = current?.name;
  const nextAlbum = albums[index + 1]?.name;
  const theme = album ? themeFor(album) : undefined;
  // The next album's colors show through as the card is dragged away.
  const peek = leaving ? 1 : Math.min(1, Math.abs(drag) / THRESHOLD) * 0.8;

  function decide(direction: 1 | -1) {
    if (leaving || !album) return;
    const rest = selected.filter((a) => a !== album);
    onChange(direction === 1 ? [...rest, album] : rest);
    setLeaving(direction);
    if (direction === 1) {
      const id = Date.now();
      setBurst({ album, id });
      setTimeout(() => setBurst((shown) => (shown?.id === id ? null : shown)), 900);
      navigator.vibrate?.(30); // Not supported on iPhone; harmless there.
    }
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

  // A loved card flies away; a passed one just fades, so loving feels special.
  const offset = leaving === 1 ? 400 : leaving === -1 ? -140 : drag;

  return (
    // data-no-swipe stops these gestures from also changing the welcome step.
    <div ref={root} data-no-swipe data-bare className="flex flex-col items-center gap-2">
      {screen && createPortal(
        <>
          {album && <Backdrop key={album} theme={themeFor(album)} opacity={1} />}
          {nextAlbum && <Backdrop key={nextAlbum} theme={themeFor(nextAlbum)} opacity={peek} />}
        </>,
        screen,
      )}

      <p aria-live="polite" className="text-center text-[0.95rem] text-white/85">
        {album ? "Swipe right to love it, left to pass." : "That's every album!"}
        <span className="block min-h-5 text-sm italic" style={{ color: theme?.accent }}>{theme?.note}</span>
      </p>

      <div className="relative aspect-[4/5] w-[min(70%,26dvh)]">
        {burst && <Burst key={burst.id} theme={themeFor(burst.album)} />}
        {current ? (
          <>
            {albums[index + 1] && <Cover album={albums[index + 1]} className="scale-95 opacity-50" />}
            <div
              key={album}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => { start.current = null; setDrag(0); }}
              className={`absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing ${start.current === null ? "transition duration-250" : ""}`}
              style={{
                transform: `translateX(${offset}px) rotate(${offset / 18}deg)`,
                opacity: leaving ? 0 : 1,
                filter: leaving === 1 && album === "The Sin: Vanish" ? "blur(14px)" : undefined,
              }}
            >
              <Cover album={current} />
              <span aria-hidden className="absolute left-3 top-3 -rotate-12 rounded-lg border-2 border-emerald-300 bg-black/60 px-2 py-1 font-bold text-emerald-300" style={{ opacity: Math.max(0, offset / THRESHOLD) }}>
                LOVE ♥
              </span>
              <span aria-hidden className="absolute right-3 top-3 rotate-12 rounded-lg border-2 border-rose-300 bg-black/60 px-2 py-1 font-bold text-rose-300" style={{ opacity: Math.max(0, -offset / THRESHOLD) }}>
                PASS
              </span>
              {selected.includes(current.name) && !leaving && (
                <span className="absolute -right-2 -top-2 flex size-8 items-center justify-center rounded-full bg-pink-500 shadow-lg">♥</span>
              )}
            </div>
          </>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 rounded-3xl border border-white/25 p-3 text-center" style={{ background: eraMix(selected) }}>
            {selected.length > 0 && <p className="text-lg font-bold [text-shadow:0_1px_6px_#000]">Your era mix</p>}
            <p className="min-h-0 overflow-y-auto rounded-lg bg-black/55 px-2 py-1 text-sm">{selected.join(" · ") || "No favorites yet."}</p>
            <button type="button" onClick={() => setIndex(0)} className="min-h-11 shrink-0 rounded-full border border-white/25 bg-black/40 px-4">
              ↺ Swipe again
            </button>
          </div>
        )}
      </div>

      {/* The latest loves, stacked like photocards. The rest are counted, so nothing scrolls. */}
      <div aria-label={`Your favorites: ${selected.join(", ") || "none yet"}`} role="img" className="flex h-11 items-center justify-center gap-3">
        {selected.length ? (
          <>
            <span className="flex items-center">
              {selected.slice(-SHELF).map((name, i) => {
                const cover = albums.find((a) => a.name === name)?.cover;
                return (
                  <span key={name} className={`pop-in relative -ml-3 size-10 overflow-hidden rounded-lg border-2 border-white shadow-lg first:ml-0 ${i % 2 ? "rotate-6" : "-rotate-6"}`} style={{ background: eraMix([name]) }}>
                    {cover && <Image src={`/assets/albums/${cover}`} alt="" fill sizes="40px" className="object-cover" />}
                  </span>
                );
              })}
              {selected.length > SHELF && (
                <span className="relative -ml-3 flex size-10 items-center justify-center rounded-lg border-2 border-white bg-black/70 text-sm font-semibold">
                  +{selected.length - SHELF}
                </span>
              )}
            </span>
            <span className="text-sm font-medium">♥ {selected.length} loved</span>
          </>
        ) : (
          <span className="text-sm text-white/70">♡ Your favs land here</span>
        )}
      </div>

      {album && (
        <div className="flex items-center gap-5">
          <button type="button" aria-label={`Pass on ${album}`} onClick={() => decide(-1)} className="size-12 rounded-full border border-white/25 bg-black/30 text-2xl text-rose-300 active:scale-90">
            ✕
          </button>
          <button type="button" aria-label="Previous album" disabled={index === 0} onClick={() => setIndex(index - 1)} className="size-11 rounded-full border border-white/25 bg-black/30 text-lg disabled:opacity-30">
            ↺
          </button>
          <button type="button" aria-label={`Add ${album} to favorites`} onClick={() => decide(1)} className="size-12 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 text-2xl active:scale-90">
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
      <span className="block px-2 py-2 text-center text-sm font-semibold leading-tight">{name}</span>
    </span>
  );
}
