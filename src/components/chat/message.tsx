"use client";

import Link from "next/link";
import { useState } from "react";
import { MENTION, preview, REACTIONS, type Message, type Reaction } from "@/lib/chat";
import MessageMedia from "./media";
import NoteQuote from "./note-quote";

/** Message text, with @names of people in this chat picked out. */
function Body({ text, usernames, me }: { text: string; usernames: Set<string>; me?: string }) {
  // Splitting on a capturing pattern puts the names at the odd positions.
  return text.split(MENTION).map((part, i) => {
    const name = part.slice(1).toLowerCase();
    if (i % 2 === 0 || !usernames.has(name)) return part;
    return <Link key={i} href={`/u/${name}`} className={`font-semibold ${name === me ? "rounded bg-amber-300 px-0.5 text-[#14082e]" : "underline underline-offset-2"}`}>{part}</Link>;
  });
}

type Props = {
  message: Message;
  userId: string;
  sender?: string;
  usernames: Set<string>;
  myUsername?: string;
  quote?: { name: string; text: string };
  reactions: Reaction[];
  pinned: boolean;
  canPin: boolean;
  active: boolean;
  onToggle: () => void;
  onReply: () => void;
  onReact: (emoji: string) => void;
  onPin: () => void;
  onDelete: () => void;
  onJump: (id: number) => void;
  senderUsername?: string;
  onLoad: () => void;
};

export default function MessageRow({ message, userId, sender, usernames, myUsername, quote, reactions, pinned, canPin, active, onToggle, onReply, onReact, onPin, onDelete, onJump, senderUsername, onLoad }: Props) {
  const mine = message.sender_id === userId;
  const [flash, setFlash] = useState(false);
  const counts = new Map<string, { count: number; mine: boolean }>();
  for (const reaction of reactions) {
    const entry = counts.get(reaction.emoji) ?? { count: 0, mine: false };
    counts.set(reaction.emoji, { count: entry.count + 1, mine: entry.mine || reaction.user_id === userId });
  }

  return (
    <li id={`message-${message.id}`} onAnimationEnd={() => setFlash(false)} onFocus={(e) => { if (e.target === e.currentTarget) setFlash(true); }} tabIndex={-1} className={`mb-2 flex scroll-mt-4 flex-col rounded-lg outline-none ${flash ? "message-flash" : ""} ${mine ? "items-end" : "items-start"}`}>
      {sender && (senderUsername
        ? <Link href={`/u/${senderUsername}`} className="px-2 py-0.5 text-xs text-white/60 hover:underline">{sender}</Link>
        : <span className="px-2 text-xs text-white/60">{sender}</span>)}
      {message.reply_to && (
        <button type="button" onClick={() => onJump(message.reply_to!)} className="mb-0.5 max-w-[80%] rounded-lg border-l-2 border-pink-300 bg-white/[.08] px-2 py-1 text-left text-xs">
          <span className="block truncate font-semibold text-pink-200">{quote?.name ?? "Reply"}</span>
          <span className="block truncate text-white/70">{quote?.text ?? "Earlier message"}</span>
        </button>
      )}
      {message.note_id && <NoteQuote noteId={message.note_id} userId={userId} onLoad={onLoad} />}
      <div className={`flex w-full items-center gap-1 ${mine ? "flex-row-reverse" : ""}`}>
        {message.media_path ? (
          <div className="flex min-w-0 max-w-[calc(100%-2.5rem)] flex-col items-start">
            <MessageMedia message={message} userId={userId} onLoad={onLoad} />
          </div>
        ) : (
          <p className={`min-w-0 max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-sm ${mine ? "bg-gradient-to-r from-pink-500 to-violet-500" : "bg-white/15"}`}>
            <Body text={message.body} usernames={usernames} me={myUsername} />
          </p>
        )}
        <button type="button" aria-label="Message options" aria-expanded={active} onClick={onToggle} className="size-9 shrink-0 touch-manipulation rounded-full text-white/50 hover:bg-white/10">⋯</button>
      </div>
      {active && (
        <div className="my-1 flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-white/15 bg-[#1d0f3d] p-1">
          {REACTIONS.map((emoji) => (
            <button key={emoji} type="button" aria-label={`React ${emoji}`} aria-pressed={counts.get(emoji)?.mine ?? false} onClick={() => onReact(emoji)} className="size-10 rounded-full text-xl hover:bg-white/10 aria-pressed:bg-white/20">{emoji}</button>
          ))}
          <button type="button" onClick={onReply} className="h-10 rounded-full px-3 text-sm hover:bg-white/10">↩ Reply</button>
          {canPin && <button type="button" onClick={onPin} className="h-10 rounded-full px-3 text-sm hover:bg-white/10">📌 {pinned ? "Unpin" : "Pin"}</button>}
          {mine && <button type="button" onClick={onDelete} className="h-10 rounded-full px-3 text-sm text-pink-200 hover:bg-white/10">🗑 Delete</button>}
        </div>
      )}
      {counts.size > 0 && (
        <div className="mt-0.5 flex flex-wrap gap-1">
          {[...counts].map(([emoji, { count, mine: reacted }]) => (
            <button key={emoji} type="button" aria-pressed={reacted} aria-label={`${emoji} ${count}`} onClick={() => onReact(emoji)} className="h-7 rounded-full border border-white/15 bg-white/[.08] px-2 text-xs aria-pressed:border-pink-300 aria-pressed:bg-pink-500/30">{emoji} {count}</button>
          ))}
        </div>
      )}
      <time dateTime={message.created_at} className="px-2 text-[0.65rem] text-white/40">
        {pinned && "📌 "}
        {new Date(message.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
      </time>
    </li>
  );
}

/** Used for quotes and the pinned bar. */
export const describe = (message: Message, name?: string) => ({ name: name ?? "Someone", text: preview(message) });
