"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Avatar from "@/components/avatar";
import { useOnline } from "@/components/chat/presence";
import { Bell, useUnread } from "@/components/chat/unread";
import { CHAT_COLUMNS, PERSON_COLUMNS, partner, type Chat, type Person } from "@/lib/chat";
import { createClient } from "@/lib/supabase/client";

const field = "h-9 w-full min-w-0 rounded-lg border border-white/20 bg-white/[.06] px-3 text-base placeholder:text-sm placeholder:text-white/40 focus:border-pink-200 focus:outline-none";
const row = "flex min-h-12 w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm text-left hover:bg-white/10 disabled:opacity-60";

function RoomIcon({ name }: { name: string }) {
  return <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-violet-500 font-semibold uppercase">{name[0]}</span>;
}

function PersonRow({ person }: { person: Person }) {
  return (
    <>
      <Avatar avatar={person.avatar} accessory={person.accessory} color={person.color} className="size-9" />
      <span className="min-w-0">
        <span className="block truncate font-medium">{person.display_name}</span>
        <span className="block truncate text-xs text-white/60">@{person.username}</span>
      </span>
    </>
  );
}

export default function ChatList({ userId }: { userId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [tab, setTab] = useState(useSearchParams().get("tab") === "rooms" ? "rooms" : "chats");
  const [chats, setChats] = useState<Chat[] | null>(null);
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [roomName, setRoomName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { counts } = useUnread();
  const online = useOnline();

  // Everything RLS lets this person see: their direct chats and all rooms.
  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("chats")
      .select(CHAT_COLUMNS)
      .order("last_message_at", { ascending: false })
      .limit(100);
    if (error) setError("Couldn't load your chats.");
    else setChats(data as unknown as Chat[]);
  }, []);

  // Reload on navigation, and when a message arrives in any of their chats.
  useEffect(() => {
    const supabase = createClient();
    let closed = false;
    const channel = supabase.channel(`chat-list-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, load);
    supabase.realtime.setAuth().then(() => {
      if (closed) return;
      channel.subscribe();
      load();
    });
    return () => {
      closed = true;
      supabase.removeChannel(channel);
    };
  }, [load, pathname]);

  // Only letters, numbers, spaces and _ reach the filter, so input can't change it.
  const term = query.replace(/[^\p{L}\p{N}_ ]/gu, "").trim();
  useEffect(() => {
    if (term.length < 2) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const { data } = await createClient()
        .from("profiles")
        .select(PERSON_COLUMNS)
        .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
        .not("onboarded_at", "is", null)
        .neq("id", userId)
        .limit(20);
      if (!stale) setPeople((data ?? []) as Person[]);
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [term, userId]);

  async function open(action: PromiseLike<{ data: unknown; error: { code?: string } | null }>, failure: string) {
    setBusy(true);
    setError("");
    const { data, error } = await action;
    setBusy(false);
    if (error) return setError(error.code === "23505" ? "That room name is taken." : failure);
    setQuery("");
    setRoomName("");
    router.push(`/chats/${data}`);
  }

  function createRoom(event: FormEvent) {
    event.preventDefault();
    if (roomName.trim().length < 3) return setError("Room names need at least 3 characters.");
    open(createClient().rpc("create_room", { room_name: roomName.trim() }), "Couldn't create that room.");
  }

  const joined = (chat: Chat) => chat.chat_members.some((m) => m.user_id === userId);
  const directs = chats?.filter((c) => c.kind === "direct") ?? [];
  const rooms = chats?.filter((c) => c.kind === "room") ?? [];
  // Joined rooms first.
  rooms.sort((a, b) => Number(joined(b)) - Number(joined(a)));
  const shown = tab === "rooms" ? rooms : directs;

  return (
    <>
      <div className="flex flex-col gap-2 p-3 pb-1.5">
        <h1 className="text-lg font-semibold">Chats</h1>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search people" placeholder="🔍 Search people" autoComplete="off" className={field} />
        {!query && (
          <div className="flex gap-1 rounded-lg bg-white/[.06] p-0.5">
            {[["chats", "Personal"], ["rooms", "Rooms"]].map(([key, label]) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => { setTab(key); setError(""); }} className="h-7 flex-1 rounded-md text-xs text-white/70 aria-pressed:bg-white/15 aria-pressed:text-white">
                {label}
                {chats?.some((c) => c.kind === (key === "rooms" ? "room" : "direct") && counts[c.id]) && <span aria-label="unread"> 🔔</span>}
              </button>
            ))}
          </div>
        )}
        {!query && tab === "rooms" && (
          <form onSubmit={createRoom} className="flex gap-2">
            <input value={roomName} onChange={(e) => setRoomName(e.target.value)} maxLength={40} aria-label="New room name" placeholder="Name a new room" className={field} />
            <button type="submit" disabled={busy} className="h-9 shrink-0 rounded-lg bg-gradient-to-r from-pink-500 to-violet-500 px-3 text-sm font-medium disabled:opacity-60">Create</button>
          </form>
        )}
        {error && <p role="alert" className="text-sm text-pink-200">{error}</p>}
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {query
          ? term.length >= 2 && people.map((person) => (
              <li key={person.id}>
                <button type="button" disabled={busy} onClick={() => open(createClient().rpc("start_direct_chat", { other: person.id }), "Couldn't open that chat.")} className={row}>
                  <PersonRow person={person} />
                </button>
              </li>
            ))
          : shown.map((chat) => {
              const person = partner(chat, userId);
              return (
                <li key={chat.id}>
                  <Link href={`/chats/${chat.id}`} aria-current={pathname === `/chats/${chat.id}` ? "page" : undefined} className={`${row} aria-[current=page]:bg-white/10`}>
                    {chat.kind === "room" ? (
                      <>
                        <RoomIcon name={chat.name!} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{chat.name}</span>
                          <span className="block text-xs text-white/60">
                            {chat.chat_members.length} {chat.chat_members.length === 1 ? "member" : "members"}{joined(chat) && " · joined"}
                          </span>
                        </span>
                      </>
                    ) : (
                      person && (
                        <>
                          <PersonRow person={person} />
                          {online.has(person.id) && <span className="size-2.5 shrink-0 rounded-full bg-emerald-400"><span className="sr-only">Online</span></span>}
                        </>
                      )
                    )}
                    <Bell count={counts[chat.id] ?? 0} className="ml-auto" />
                  </Link>
                </li>
              );
            })}
        {query && (
          <li className="px-3 py-2 text-sm text-white/60">
            {term.length < 2 ? "Type at least 2 letters." : !people.length && "No one found yet."}
          </li>
        )}
        {!query && chats && !shown.length && (
          <li className="px-3 py-4 text-center text-sm text-white/60">
            {tab === "rooms" ? "No rooms yet. Start the first one!" : "No chats yet. Search for someone above."}
          </li>
        )}
      </ul>
    </>
  );
}
