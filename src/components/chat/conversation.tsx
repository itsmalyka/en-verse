"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Avatar from "@/components/avatar";
import { useUnread } from "@/components/chat/unread";
import { CHAT_COLUMNS, partner, type Chat, type Message, type Reaction } from "@/lib/chat";
import { createClient } from "@/lib/supabase/client";
import Composer from "./composer";
import Members from "./members";
import MessageRow, { describe } from "./message";
import PartyPopup, { PARTY_ROOM } from "./party-popup";
import { useOnline, useTyping } from "./presence";

// Adds messages without duplicates, oldest first.
const merge = (current: Message[], incoming: Message[]) =>
  [...new Map([...current, ...incoming].map((m) => [m.id, m])).values()].sort((a, b) => a.id - b.id);

export default function Conversation({ chatId, userId }: { chatId: string; userId: string }) {
  const router = useRouter();
  const [chat, setChat] = useState<Chat | null>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [pins, setPins] = useState<Message[]>([]);
  const [showPins, setShowPins] = useState(false);
  const [active, setActive] = useState<number>();
  const [replyTo, setReplyTo] = useState<Message>();
  const online = useOnline();
  // The party plays once per visit, when you send a message yourself. Opening the
  // room, or someone else writing in it, never starts it.
  const [party, setParty] = useState<"waiting" | "playing" | "over">("waiting");
  const celebrate = useCallback(() => setParty((now) => (now === "waiting" ? "playing" : now)), []);
  const [showMembers, setShowMembers] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const toBottom = () => bottom.current?.scrollIntoView({ block: "end" });
  const { markRead } = useUnread();
  const member = chat?.chat_members.some((m) => m.user_id === userId) ?? false;

  const { typers, typing, stopped } = useTyping(chatId, userId, member);

  // Kept apart from messages, which still load if these can't.
  const loadExtras = useCallback(async () => {
    const supabase = createClient();
    const [reacted, pinned] = await Promise.all([
      supabase.from("message_reactions").select("message_id, user_id, emoji").eq("chat_id", chatId).order("message_id", { ascending: false }).limit(1000),
      supabase.from("pinned_messages").select("messages(*)").eq("chat_id", chatId).order("pinned_at", { ascending: false }),
    ]);
    if (reacted.data) setReactions(reacted.data);
    if (pinned.data) setPins((pinned.data as unknown as { messages: Message }[]).map((row) => row.messages));
  }, [chatId]);

  useEffect(() => {
    if (!member) return;
    const supabase = createClient();
    let closed = false;
    // Its own channel, so messages keep arriving if these tables are missing.
    // Removals can't be filtered by chat, so any change reloads.
    const channel = supabase.channel(`chat-extras-${chatId}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, loadExtras)
      .on("postgres_changes", { event: "*", schema: "public", table: "pinned_messages" }, loadExtras);
    supabase.realtime.setAuth().then(() => {
      if (!closed) channel.subscribe();
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request returns
    loadExtras();
    return () => {
      closed = true;
      supabase.removeChannel(channel);
    };
  }, [chatId, member, loadExtras]);

  const loadChat = useCallback(async () => {
    const { data } = await createClient().from("chats").select(CHAT_COLUMNS).eq("id", chatId).maybeSingle();
    setChat(data as unknown as Chat | null);
  }, [chatId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request returns
    loadChat();
  }, [loadChat]);

  useEffect(() => {
    if (!member) return;
    const supabase = createClient();
    let closed = false;
    const load = async () => {
      const { data, error } = await supabase.from("messages").select("*").eq("chat_id", chatId).order("id", { ascending: false }).limit(100);
      if (error) setError("Couldn't load messages.");
      else setMessages((current) => merge(current, data as Message[]));
    };
    const channel = supabase.channel(`chat-${chatId}-${crypto.randomUUID()}`).on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `chat_id=eq.${chatId}` },
      (payload) => {
        const message = payload.new as Message;
        setMessages((current) => merge(current, [message]));
        stopped(message.sender_id);
        // Someone who joined a room after this screen opened.
        loadChat();
      },
    ).on(
      "postgres_changes",
      // Deletes can't be filtered by chat; ids are unique, so removing by id is safe.
      { event: "DELETE", schema: "public", table: "messages" },
      (payload) => {
        const id = (payload.old as { id?: number }).id;
        if (id === undefined) return;
        setMessages((current) => current.filter((m) => m.id !== id));
        setPins((current) => current.filter((m) => m.id !== id));
      },
    );
    supabase.realtime.setAuth().then(() => {
      // Loading once subscribed means nothing slips in between.
      if (!closed) channel.subscribe((status) => { if (status === "SUBSCRIBED") load(); });
    });
    load();
    return () => {
      closed = true;
      supabase.removeChannel(channel);
    };
  }, [chatId, member, loadChat, stopped]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  // Messages count as read once they are on a visible screen.
  const latest = messages.at(-1)?.id;
  useEffect(() => {
    if (!member || !latest) return;
    const read = () => { if (document.visibilityState === "visible") markRead(chatId); };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [chatId, member, latest, markRead]);

  async function join() {
    setBusy(true);
    const { error } = await createClient().from("chat_members").insert({ chat_id: chatId });
    setBusy(false);
    if (error) setError("Couldn't join this room.");
    else loadChat();
  }

  async function leave() {
    if (!window.confirm("Leave this room?")) return;
    const { error } = await createClient().from("chat_members").delete().eq("chat_id", chatId).eq("user_id", userId);
    if (error) setError("Couldn't leave this room.");
    else router.push("/chats?tab=rooms");
  }

  async function react(message: Message, emoji: string) {
    setActive(undefined);
    const table = createClient().from("message_reactions");
    const mine = reactions.some((r) => r.message_id === message.id && r.user_id === userId && r.emoji === emoji);
    const { error } = mine
      ? await table.delete().eq("message_id", message.id).eq("user_id", userId).eq("emoji", emoji)
      : await table.insert({ chat_id: chatId, message_id: message.id, emoji });
    setError(error ? "Couldn't save your reaction." : "");
    loadExtras();
  }

  async function togglePin(message: Message) {
    setActive(undefined);
    const table = createClient().from("pinned_messages");
    const { error } = pins.some((p) => p.id === message.id)
      ? await table.delete().eq("message_id", message.id)
      : await table.insert({ chat_id: chatId, message_id: message.id });
    setError(error ? "Couldn't update the pin." : "");
    loadExtras();
  }

  async function remove(message: Message) {
    setActive(undefined);
    if (!window.confirm("Delete this message for everyone?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("messages").delete().eq("id", message.id);
    if (error) return setError("Couldn't delete that message.");
    setError("");
    setMessages((current) => current.filter((m) => m.id !== message.id));
    setPins((current) => current.filter((m) => m.id !== message.id));
    if (message.media_path) await supabase.storage.from("chat-media").remove([message.media_path]);
  }

  function jump(id: number) {
    const row = document.getElementById(`message-${id}`);
    if (!row) return setError("That message is too old to show here.");
    setError("");
    setShowPins(false);
    row.scrollIntoView({ block: "center" });
    row.focus({ preventScroll: true });
  }

  if (chat === undefined) return <p className="m-auto">Opening chat…</p>;
  if (chat === null) {
    return (
      <p className="m-auto p-6 text-center">
        This chat isn&apos;t available. <Link href="/chats" className="underline">Back to chats</Link>
      </p>
    );
  }

  const person = chat.kind === "direct" ? partner(chat, userId) : undefined;
  const people = new Map(chat.chat_members.map((m) => [m.user_id, m.profiles]));

  const me = people.get(userId);
  const usernames = new Set(chat.chat_members.map((m) => m.profiles.username));
  const byId = new Map([...pins, ...messages].map((m) => [m.id, m]));
  const nameOf = (id: string) => (id === userId ? "You" : people.get(id)?.display_name);
  const quoted = (id?: number | null) => {
    const message = id ? byId.get(id) : undefined;
    return message && describe(message, nameOf(message.sender_id));
  };
  const canPin = chat.kind === "direct" || chat.created_by === userId;
  const here = chat.chat_members.filter((m) => online.has(m.user_id)).length;
  const typingNames = typers.map((id) => people.get(id)?.display_name ?? "Someone");
  const status = person
    ? online.has(person.id) ? "🟢 Online" : `@${person.username}`
    : `${chat.chat_members.length} in this room${here ? ` · ${here} online` : ""}`;

  const title = "flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-lg text-left hover:bg-white/10 md:pl-2";
  const heading = (
    <span className="min-w-0 flex-1">
      <span role="heading" aria-level={2} className="block truncate text-sm font-semibold">{person?.display_name ?? chat.name}</span>
      <span className="block truncate text-xs text-white/60">{status}{!person && " ›"}</span>
    </span>
  );

  return (
    <>
      <header className="flex items-center gap-3 border-b border-white/10 bg-[#14082e]/60 px-2 py-1.5 backdrop-blur-xl">
        <Link href="/chats" aria-label="Back to chats" className="flex size-9 items-center justify-center text-2xl md:hidden">‹</Link>
        {/* The other person's profile, or the room's members. */}
        {person ? (
          <Link href={`/u/${person.username}`} className={title}>
            <Avatar avatar={person.avatar} accessory={person.accessory} color={person.color} className="size-8" />
            {heading}
          </Link>
        ) : (
          <button type="button" onClick={() => setShowMembers(true)} className={title}>{heading}</button>
        )}
        {chat.kind === "room" && member && (
          <button type="button" onClick={leave} className="h-9 px-2 text-xs text-white/70">Leave</button>
        )}
      </header>

      {party === "playing" && chat.kind === "room" && chat.name?.toLowerCase() === PARTY_ROOM.toLowerCase() && (
        <PartyPopup onClose={() => setParty("over")} />
      )}

      {showMembers && (
        <Members
          title={chat.name ?? "Chat"}
          people={chat.chat_members.map((m) => m.profiles)}
          userId={userId}
          addTo={member ? chatId : undefined}
          onAdded={loadChat}
          onClose={() => setShowMembers(false)}
        />
      )}

      {member && pins.length > 0 && (
        <div className="border-b border-white/10 bg-[#1d0f3d]/80 text-xs">
          <div className="flex items-center">
            <button type="button" onClick={() => jump(pins[0].id)} className="min-h-10 min-w-0 flex-1 truncate px-3 text-left">
              📌 <span className="font-semibold">{nameOf(pins[0].sender_id) ?? "Someone"}:</span> {quoted(pins[0].id)?.text}
            </button>
            <button type="button" aria-expanded={showPins} onClick={() => setShowPins(!showPins)} className="min-h-10 shrink-0 px-3 text-pink-200">
              {pins.length} pinned {showPins ? "▴" : "▾"}
            </button>
          </div>
          {showPins && (
            <ul className="max-h-48 overflow-y-auto border-t border-white/10">
              {pins.map((pin) => (
                <li key={pin.id} className="flex items-center">
                  <button type="button" onClick={() => jump(pin.id)} className="min-h-10 min-w-0 flex-1 truncate px-3 text-left">
                    <span className="font-semibold">{nameOf(pin.sender_id) ?? "Someone"}:</span> {quoted(pin.id)?.text}
                  </button>
                  {canPin && <button type="button" onClick={() => togglePin(pin)} className="min-h-10 shrink-0 px-3 text-white/70">Unpin</button>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!member ? (
        <div className="m-auto flex flex-col items-center gap-3 p-6 text-center">
          <p>Join {chat.name} to read and send messages.</p>
          <button type="button" onClick={join} disabled={busy} className="h-9 rounded-lg bg-gradient-to-r from-pink-500 to-violet-500 px-4 text-sm font-medium disabled:opacity-60">Join room</button>
          <p role="alert" className="text-sm text-pink-200">{error}</p>
        </div>
      ) : (
        <>
          <ol aria-live="polite" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
            {!messages.length && <li className="py-6 text-center text-white/60">Say hi ✦</li>}
            {messages.map((message) => (
              <MessageRow
                key={message.id}
                message={message}
                userId={userId}
                sender={message.sender_id !== userId && chat.kind === "room" ? people.get(message.sender_id)?.display_name ?? "Left the room" : undefined}
                usernames={usernames}
                myUsername={me?.username}
                quote={quoted(message.reply_to)}
                reactions={reactions.filter((r) => r.message_id === message.id)}
                pinned={pins.some((p) => p.id === message.id)}
                canPin={canPin}
                active={active === message.id}
                onToggle={() => setActive(active === message.id ? undefined : message.id)}
                onReply={() => { setReplyTo(message); setActive(undefined); }}
                onReact={(emoji) => react(message, emoji)}
                onPin={() => togglePin(message)}
                onDelete={() => remove(message)}
                onJump={jump}
                senderUsername={people.get(message.sender_id)?.username}
                onLoad={toBottom}
              />
            ))}
            <div ref={bottom} />
          </ol>
          <p role="status" className="h-4 shrink-0 truncate px-4 text-xs italic text-white/60">
            {typingNames.length > 2 ? "Several people are typing…" : typingNames.length > 0 && `${typingNames.join(" and ")} ${typingNames.length === 1 ? "is" : "are"} typing…`}
          </p>
          {error && <p role="alert" className="pb-1 text-center text-sm text-pink-200">{error}</p>}
          <Composer
            chatId={chatId}
            userId={userId}
            people={chat.chat_members.map((m) => m.profiles).filter((p) => p.id !== userId)}
            replyTo={replyTo && { id: replyTo.id, ...describe(replyTo, nameOf(replyTo.sender_id)) }}
            onCancelReply={() => setReplyTo(undefined)}
            onTyping={typing}
            onSent={(message) => {
              setMessages((current) => merge(current, [message]));
              setReplyTo(undefined);
              celebrate();
            }}
          />
        </>
      )}
    </>
  );
}
