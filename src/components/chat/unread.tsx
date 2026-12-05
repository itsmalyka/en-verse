"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { mentions, preview, type Message } from "@/lib/chat";

type Unread = {
  counts: Record<string, number>;
  refresh: () => Promise<void>;
  markRead: (chatId: string) => Promise<void>;
};

const UnreadContext = createContext<Unread>({ counts: {}, refresh: async () => {}, markRead: async () => {} });
export const useUnread = () => useContext(UnreadContext);

/** A bell with the number of unread messages. */
export function Bell({ count, className = "" }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span className={`flex h-5 shrink-0 items-center gap-0.5 rounded-full bg-pink-500 px-1.5 text-[0.65rem] font-semibold leading-none text-white ${className}`}>
      <span aria-hidden>🔔</span>
      {count > 99 ? "99+" : count}
      <span className="sr-only"> unread</span>
    </span>
  );
}

export default function UnreadProvider({ children }: { children: React.ReactNode }) {
  const [counts, setCounts] = useState<Record<string, number>>({});

  const refresh = useCallback(async () => {
    const { data, error } = await createClient().rpc("unread_counts");
    if (error) return;
    setCounts(Object.fromEntries((data as { chat_id: string; unread: number }[]).map((row) => [row.chat_id, row.unread])));
  }, []);

  const markRead = useCallback(async (chatId: string) => {
    await createClient().rpc("mark_chat_read", { chat: chatId });
    await refresh();
  }, [refresh]);

  return (
    <UnreadContext.Provider value={{ counts, refresh, markRead }}>
      {children}
      {/* Its own boundary, so reading the address doesn't hold up the page. */}
      <Suspense>
        <Notifications />
      </Suspense>
    </UnreadContext.Provider>
  );
}

type Toast = { id: number; chatId: string; title: string; body: string };

// Listens for new messages and pops them up, except for the chat on screen.
function Notifications() {
  const { refresh } = useUnread();
  const pathname = usePathname();
  const path = useRef(pathname);
  const [toast, setToast] = useState<Toast>();

  useEffect(() => {
    path.current = pathname;
    refresh();
  }, [pathname, refresh]);

  useEffect(() => {
    const supabase = createClient();
    let closed = false;

    async function announce(message: Message) {
      refresh();
      const { data: auth } = await supabase.auth.getSession();
      if (message.sender_id === auth.session?.user.id) return;
      if (path.current === `/chats/${message.chat_id}` && document.visibilityState === "visible") return;
      const [{ data: sender }, { data: chat }, { data: me }] = await Promise.all([
        supabase.from("profiles").select("display_name").eq("id", message.sender_id).maybeSingle(),
        supabase.from("chats").select("name").eq("id", message.chat_id).maybeSingle(),
        supabase.from("profiles").select("username").eq("id", auth.session?.user.id ?? "").maybeSingle(),
      ]);
      if (closed) return;
      const name = sender?.display_name ?? "Someone";
      const who = me?.username && mentions(message.body, me.username) ? `${name} mentioned you` : name;
      setToast({ id: message.id, chatId: message.chat_id, title: chat?.name ? `${who} in ${chat.name}` : who, body: preview(message) });
    }

    // RLS only delivers messages from this person's own chats.
    const channel = supabase.channel(`notify-${crypto.randomUUID()}`).on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages" },
      (payload) => announce(payload.new as Message),
    );
    supabase.realtime.setAuth().then(() => {
      if (!closed) channel.subscribe();
    });
    // Catches up after the tab or phone has been asleep.
    const wake = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", wake);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", wake);
      supabase.removeChannel(channel);
    };
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 top-3 z-50 md:left-auto md:w-80">
      {toast && pathname !== `/chats/${toast.chatId}` && (
        <div className="pointer-events-auto flex items-start gap-2 rounded-2xl border border-white/15 bg-[#1d0f3d] p-3 text-white shadow-xl">
          <span aria-hidden>🔔</span>
          <Link href={`/chats/${toast.chatId}`} onClick={() => setToast(undefined)} className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{toast.title}</span>
            <span className="block truncate text-xs text-white/70">{toast.body}</span>
          </Link>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(undefined)} className="size-6 shrink-0 rounded-full text-white/70 hover:bg-white/10">✕</button>
        </div>
      )}
    </div>
  );
}
