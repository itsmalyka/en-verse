"use client";

import { useState, type KeyboardEvent } from "react";
import { SONGS, SONG_LIMIT } from "@/lib/songs";

// Ignores case, spaces and punctuation, so "drunkdazed" finds "Drunk-Dazed".
const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export default function SongPicker({ selected, onChange }: { selected: string[]; onChange: (songs: string[]) => void }) {
  const [query, setQuery] = useState("");
  const full = selected.length >= SONG_LIMIT;
  const typed = query.trim();
  const matches = SONGS.filter((song) => simplify(song).includes(simplify(query)));
  const isNew = typed && ![...SONGS, ...selected].some((song) => simplify(song) === simplify(typed));

  const toggle = (song: string) => {
    if (selected.includes(song)) onChange(selected.filter((s) => s !== song));
    else if (!full) onChange([...selected, song]);
  };

  // Enter picks the top result instead of moving to the next step.
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const song = matches[0] ?? typed;
    if (!typed || full) return;
    if (!selected.includes(song)) toggle(song);
    setQuery("");
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[0.95rem] text-white/85">
        Pick up to {SONG_LIMIT} ({selected.length}/{SONG_LIMIT})
      </legend>

      {selected.length > 0 && (
        <ul className="flex gap-2 overflow-x-auto">
          {selected.map((song) => (
            <li key={song} className="shrink-0">
              <button type="button" onClick={() => toggle(song)} aria-label={`Remove ${song}`} className="min-h-11 rounded-full border border-pink-200 bg-pink-400/40 px-4 text-[0.95rem]">
                ♪ {song} <span aria-hidden>✕</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKeyDown}
        maxLength={60}
        autoComplete="off"
        aria-label="Search songs"
        placeholder="🔍 Search songs"
        className="w-full rounded-xl border border-white/20 bg-white/[.06] px-4 py-2.5 text-base placeholder:text-white/40 focus:border-pink-200 focus:outline-none"
      />

      <ul className="h-[clamp(9rem,34dvh,20rem)] overflow-y-auto overscroll-contain rounded-xl border border-white/15 bg-white/[.04] p-1">
        {matches.map((song) => {
          const active = selected.includes(song);
          return (
            <li key={song}>
              <button
                type="button"
                aria-pressed={active}
                disabled={full && !active}
                onClick={() => toggle(song)}
                className="flex w-full items-center justify-between gap-2 min-h-11 rounded-lg px-3 py-2 text-left text-base hover:bg-white/10 aria-pressed:bg-pink-400/25 disabled:opacity-40"
              >
                {song}
                <span aria-hidden className="text-pink-200">{active ? "✓" : "＋"}</span>
              </button>
            </li>
          );
        })}
        {isNew && (
          <li>
            <button type="button" disabled={full} onClick={() => { toggle(typed); setQuery(""); }} className="w-full rounded-lg px-3 py-2 text-left text-sm text-pink-200 hover:bg-white/10 disabled:opacity-40">
              ＋ Add “{typed}”
            </button>
          </li>
        )}
      </ul>
    </fieldset>
  );
}
