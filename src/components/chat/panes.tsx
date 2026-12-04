"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import ChatList from "./list";

// Phones show the list or the conversation; desktop shows both side by side.
export default function ChatPanes({ userId, children }: { userId: string; children: React.ReactNode }) {
  return (
    <Suspense>
      <Panes userId={userId}>{children}</Panes>
    </Suspense>
  );
}

function Panes({ userId, children }: { userId: string; children: React.ReactNode }) {
  const open = usePathname().startsWith("/chats/");
  return (
    <div className="flex h-full">
      <div className={`${open ? "hidden md:flex" : "flex"} min-h-0 w-full flex-col md:w-80 md:shrink-0 md:border-r md:border-white/10`}>
        <ChatList userId={userId} />
      </div>
      <div className={`${open ? "flex" : "hidden md:flex"} min-h-0 min-w-0 flex-1 flex-col`}>{children}</div>
    </div>
  );
}
