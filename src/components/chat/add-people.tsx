"use client";

import { useEffect, useState } from "react";
import Avatar from "@/components/avatar";
import { PERSON_COLUMNS, type Person } from "@/lib/chat";
import { createClient } from "@/lib/supabase/client";

/** Search for people and add them to a room. */
export default function AddPeople({ chatId, members, onAdded }: { chatId: string; members: Person[]; onAdded: () => void }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ term: string; people: Person[] }>();
  const [adding, setAdding] = useState("");
  const [error, setError] = useState("");
  // Only letters, numbers, spaces and _ reach the filter, so input can't change it.
  const term = query.replace(/[^\p{L}\p{N}_ ]/gu, "").trim();

  useEffect(() => {
    if (term.length < 2) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const { data, error } = await createClient()
        .from("profiles")
        .select(PERSON_COLUMNS)
        .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
        .not("onboarded_at", "is", null)
        .limit(20);
      if (stale) return;
      setError(error ? "Couldn't search. Try again." : "");
      setFound({ term, people: (data ?? []) as Person[] });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [term]);

  async function add(id: string) {
    setAdding(id);
    setError("");
    const { error } = await createClient().rpc("add_to_room", { room: chatId, other: id });
    setAdding("");
    if (error) setError("Couldn't add them. Try again.");
    else onAdded();
  }

  const inRoom = new Set(members.map((person) => person.id));
  const results = term.length >= 2 && found?.term === term ? found.people : undefined;

  return (
    <div>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search people to add" placeholder="🔍 Search people" autoComplete="off" className="h-11 w-full rounded-lg border border-white/20 bg-white/[.06] px-3 text-base focus:border-pink-200 focus:outline-none" />
      {error && <p role="alert" className="pt-2 text-sm text-pink-200">{error}</p>}
      <ul className="mt-2 min-h-40">
        {results?.map((person) => (
          <li key={person.id} className="flex min-h-12 items-center gap-2.5 px-2 py-1.5 text-sm">
            <Avatar avatar={person.avatar} accessory={person.accessory} color={person.color} className="size-9" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{person.display_name}</span>
              <span className="block truncate text-xs text-white/60">@{person.username}</span>
            </span>
            {inRoom.has(person.id) ? (
              <span className="text-xs text-white/60">In room</span>
            ) : (
              <button type="button" disabled={Boolean(adding)} onClick={() => add(person.id)} aria-label={`Add ${person.display_name}`} className="h-10 shrink-0 rounded-lg bg-gradient-to-r from-pink-500 to-violet-500 px-3 font-medium disabled:opacity-60">
                {adding === person.id ? "Adding…" : "Add"}
              </button>
            )}
          </li>
        ))}
        {!results?.length && (
          <li className="px-2 py-2 text-sm text-white/60">{term.length < 2 ? "Type at least 2 letters." : results ? "No one found." : "Searching…"}</li>
        )}
      </ul>
    </div>
  );
}
