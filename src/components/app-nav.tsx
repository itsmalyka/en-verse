"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, useUnread } from "@/components/chat/unread";

const TABS = [
  { href: "/home", label: "Lounge", icon: "✦" },
  { href: "/chats", label: "Chats", icon: "💬" },
  { href: "/wall", label: "EN-board", icon: "📌" },
  { href: "/profile", label: "Profile", icon: "♡" },
];

export default function AppNav() {
  const pathname = usePathname();
  const unread = Object.values(useUnread().counts).reduce((sum, count) => sum + count, 0);
  // An open conversation takes the whole phone screen; it has its own back button.
  const inChat = pathname.startsWith("/chats/");

  return (
    <nav aria-label="Main" className={`${inChat ? "hidden md:flex" : "flex"} shrink-0 border-t border-white/10 bg-[#14082e]/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:w-52 md:flex-col md:gap-1 md:border-r md:border-t-0 md:p-3`}>
      <p className="hidden px-3 py-3 text-xl font-semibold md:block">EN-verse</p>
      {TABS.map(({ href, label, icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[0.7rem] transition md:min-h-12 md:flex-none md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-base ${active ? "text-pink-200 md:bg-white/10" : "text-white/60 hover:text-white"}`}
          >
            <span aria-hidden className="text-base leading-none md:text-xl">{icon}</span>
            {label}
            {href === "/chats" && <Bell count={unread} className="absolute left-1/2 top-0.5 ml-1 md:static md:ml-auto" />}
          </Link>
        );
      })}
    </nav>
  );
}
