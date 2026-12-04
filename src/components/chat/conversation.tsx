"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Avatar from "@/components/avatar";
import { CHAT_COLUMNS, partner, type Chat, type Message } from "@/lib/chat";
import { createClient } from "@/lib/supabase/client";

// Adds messages without duplicates, oldest first.
const merge = (current: Message[], incoming: Message[]) =>
  [...new Map([...current, ...incoming].map((m) => [m.id, m])).values()].sort((a, b) => a.id - b.id);

export default function Conversation({ chatId, userId }: { chatId: string; userId: string }) {
  const router = useRouter();
  const [chat, setChat] = useState<Chat | null>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const member = chat?.chat_members.some((m) => m.user_id === userId) ?? false;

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
        // Someone who joined a room after this screen opened.
        loadChat();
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
  }, [chatId, member, loadChat]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError("");
    const { data, error } = await createClient().from("messages").insert({ chat_id: chatId, body }).select().single();
    setBusy(false);
    if (error) return setError("Message not sent. Try again.");
    setText("");
    setMessages((current) => merge(current, [data as Message]));
  }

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

  return (
    <>
      <header className="flex items-center gap-3 border-b border-white/10 bg-[#14082e]/60 px-2 py-1.5 backdrop-blur-xl">
        <Link href="/chats" aria-label="Back to chats" className="flex size-9 items-center justify-center text-2xl md:hidden">‹</Link>
        {person && <Avatar avatar={person.avatar} accessory={person.accessory} color={person.color} className="size-8" />}
        <div className="min-w-0 flex-1 md:pl-2">
          <h2 className="truncate text-sm font-semibold">{person?.display_name ?? chat.name}</h2>
          <p className="truncate text-xs text-white/60">{person ? `@${person.username}` : `${chat.chat_members.length} in this room`}</p>
        </div>
        {chat.kind === "room" && member && (
          <button type="button" onClick={leave} className="h-9 px-2 text-xs text-white/70">Leave</button>
        )}
      </header>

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
            {messages.map((message) => {
              const mine = message.sender_id === userId;
              return (
                <li key={message.id} className={`mb-2 flex flex-col ${mine ? "items-end" : "items-start"}`}>
                  {!mine && chat.kind === "room" && (
                    <span className="px-2 text-xs text-white/60">{people.get(message.sender_id)?.display_name ?? "Left the room"}</span>
                  )}
                  <p className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-sm ${mine ? "bg-gradient-to-r from-pink-500 to-violet-500" : "bg-white/15"}`}>
                    {message.body}
                  </p>
                  <time dateTime={message.created_at} className="px-2 text-[0.65rem] text-white/40">
                    {new Date(message.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                  </time>
                </li>
              );
            })}
            <div ref={bottom} />
          </ol>
          <form onSubmit={send} className="border-t border-white/10 bg-[#14082e]/70 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
            {error && <p role="alert" className="pb-1 text-center text-sm text-pink-200">{error}</p>}
            <div className="flex gap-2">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} aria-label="Message" placeholder="Message" autoComplete="off" enterKeyHint="send" className="h-9 min-w-0 flex-1 rounded-full border border-white/20 bg-white/[.06] px-3 text-base placeholder:text-sm placeholder:text-white/40 focus:border-pink-200 focus:outline-none" />
              <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="size-9 shrink-0 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 text-base disabled:opacity-50">➤</button>
            </div>
          </form>
        </>
      )}
    </>
  );
}
