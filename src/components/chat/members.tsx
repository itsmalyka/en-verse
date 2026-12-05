"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/avatar";
import type { Person } from "@/lib/chat";
import AddPeople from "./add-people";
import { useOnline } from "./presence";

type Props = {
  title: string;
  people: Person[];
  userId: string;
  /** Set for a room this person belongs to, so they can add others. */
  addTo?: string;
  onAdded?: () => void;
  onClose: () => void;
};

/** The people in a room. Tapping one opens their profile page. */
export default function Members({ title, people, userId, addTo, onAdded, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const online = useOnline();
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  // Online people first.
  const sorted = [...people].sort((a, b) => Number(online.has(b.id)) - Number(online.has(a.id)) || a.display_name.localeCompare(b.display_name));

  return (
    // Tapping outside, or Escape, closes it.
    <dialog ref={dialog} aria-label={adding ? "Add people" : `People in ${title}`} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="m-auto max-h-[85dvh] w-[min(94vw,24rem)] overflow-y-auto overscroll-contain rounded-3xl border border-white/15 bg-[#1d0f3d] p-0 text-white backdrop:bg-black/70">
      <div className="p-3">
        <div className="mb-2 flex items-center gap-1">
          {adding && <button type="button" aria-label="Back to everyone" onClick={() => setAdding(false)} className="size-10 shrink-0 text-2xl">‹</button>}
          <h2 className="min-w-0 flex-1 truncate px-1 font-semibold">{adding ? "Add people" : `${title} · ${people.length}`}</h2>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="size-10 shrink-0">✕</button>
        </div>

        {adding && addTo ? (
          <AddPeople chatId={addTo} members={people} onAdded={() => onAdded?.()} />
        ) : (
          <ul>
            {addTo && (
              <li>
                <button type="button" onClick={() => setAdding(true)} className="flex min-h-12 w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm font-medium text-pink-200 hover:bg-white/10">
                  <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full border border-dashed border-pink-200 text-lg">+</span>
                  Add people
                </button>
              </li>
            )}
            {sorted.map((person) => (
              <li key={person.id}>
                {/* Closed first, so it isn't still open on coming back. */}
                <Link href={`/u/${person.username}`} onClick={onClose} className="flex min-h-12 w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-white/10">
                  <Avatar avatar={person.avatar} accessory={person.accessory} color={person.color} className="size-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{person.display_name}{person.id === userId && " (you)"}</span>
                    <span className="block truncate text-xs text-white/60">@{person.username}</span>
                  </span>
                  {online.has(person.id) && <span className="size-2.5 shrink-0 rounded-full bg-emerald-400"><span className="sr-only">Online</span></span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
