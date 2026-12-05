"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const OnlineContext = createContext<ReadonlySet<string>>(new Set<string>());
/** Ids of everyone who has the app open and on screen. */
export const useOnline = () => useContext(OnlineContext);

export function OnlineProvider({ children }: { children: React.ReactNode }) {
  const [online, setOnline] = useState<ReadonlySet<string>>(new Set<string>());

  useEffect(() => {
    const supabase = createClient();
    let closed = false;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let visibility: (() => void) | undefined;

    supabase.auth.getSession().then(async ({ data }) => {
      const me = data.session?.user.id;
      await supabase.realtime.setAuth();
      if (closed || !me) return;
      const room = supabase.channel("online", { config: { private: true, presence: { key: me } } });
      channel = room;
      let joined = false;
      // A hidden tab or locked phone doesn't count as online.
      visibility = () => {
        if (!joined) return;
        if (document.visibilityState === "visible") room.track({});
        else room.untrack();
      };
      document.addEventListener("visibilitychange", visibility);
      room
        .on("presence", { event: "sync" }, () => setOnline(new Set(Object.keys(room.presenceState()))))
        .subscribe((status) => {
          joined = status === "SUBSCRIBED";
          visibility?.();
        });
    });

    return () => {
      closed = true;
      if (visibility) document.removeEventListener("visibilitychange", visibility);
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return <OnlineContext.Provider value={online}>{children}</OnlineContext.Provider>;
}

/** Who else is typing in a chat, and a way to say that you are. */
export function useTyping(chatId: string, userId: string, member: boolean) {
  const [typers, setTypers] = useState<string[]>([]);
  const send = useRef<() => void>(() => {});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const stopped = useCallback((id: string) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setTypers((current) => current.filter((other) => other !== id));
  }, []);

  useEffect(() => {
    if (!member) return;
    const supabase = createClient();
    const pending = timers.current;
    let closed = false;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    supabase.realtime.setAuth().then(() => {
      if (closed) return;
      const room = supabase.channel(`typing:${chatId}`, { config: { private: true } });
      channel = room;
      let last = 0;
      room
        .on("broadcast", { event: "typing" }, ({ payload }) => {
          const id = payload.user_id as string;
          clearTimeout(pending.get(id));
          // Fades on its own if they stop or leave.
          pending.set(id, setTimeout(() => stopped(id), 4000));
          setTypers((current) => (current.includes(id) ? current : [...current, id]));
        })
        .subscribe((status) => {
          send.current = status !== "SUBSCRIBED" ? () => {} : () => {
            if (Date.now() - last < 2000) return;
            last = Date.now();
            room.send({ type: "broadcast", event: "typing", payload: { user_id: userId } });
          };
        });
    });

    return () => {
      closed = true;
      send.current = () => {};
      pending.forEach(clearTimeout);
      pending.clear();
      setTypers([]);
      if (channel) supabase.removeChannel(channel);
    };
  }, [chatId, userId, member, stopped]);

  const typing = useCallback(() => send.current(), []);
  return { typers, typing, stopped };
}
