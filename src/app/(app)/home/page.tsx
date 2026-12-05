import type { Metadata } from "next";
import { getImageProps } from "next/image";
import Link from "next/link";
import Avatar from "@/components/avatar";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "The lounge · EN-verse" };

const SHORTCUTS = [
  { href: "/chats", title: "Chats", text: "Message ENGENEs one to one.", icon: "💬" },
  { href: "/chats?tab=rooms", title: "Chat rooms", text: "Find a room, or start your own.", icon: "🏠" },
  { href: "/wall", title: "Photo wall", text: "Pin a note for everyone.", icon: "📌" },
  { href: "/profile", title: "Your profile", text: "See your card and edit it.", icon: "♡" },
];

// The lounge has its own art: a tall one for phones, a wide one for desktop.
function Background() {
  const common = { alt: "", fill: true, sizes: "100vw" };
  const desktop = getImageProps({ ...common, src: "/assets/backgrounds/lounge_desktop.png" }).props;
  const phone = getImageProps({ ...common, src: "/assets/backgrounds/lounge_phone.jpeg", loading: "eager" }).props;

  return (
    // Fixed so it also sits behind the tabs, covering the app's default background.
    <div aria-hidden className="fixed inset-0 -z-10">
      <picture>
        <source media="(min-width: 768px)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
        <img {...phone} alt="" className="object-cover" />
      </picture>
      <div className="absolute inset-0 bg-[#14082e]/35" />
    </div>
  );
}

export default async function LoungePage() {
  const { profile } = await requireProfile();

  return (
    <div className="h-full overflow-y-auto p-3 md:p-8">
      <Background />
      <div className="mx-auto flex max-w-4xl flex-col gap-3">
        <header className="flex items-center gap-2.5">
          <Avatar avatar={profile.avatar} accessory={profile.accessory} color={profile.color} className="size-11 md:size-16" />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold md:text-2xl">Hi, {profile.display_name}.</h1>
            <p className="text-sm text-white/70 md:text-base">Welcome to the lounge.</p>
          </div>
        </header>
        <ul className="grid gap-2 md:grid-cols-2 md:gap-3 lg:grid-cols-4">
          {SHORTCUTS.map(({ href, title, text, icon }) => (
            <li key={href}>
              <Link href={href} className="flex h-full items-center gap-3 rounded-xl border border-white/15 bg-white/[.07] px-3 py-2.5 backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/[.12] md:flex-col md:items-start md:gap-4 md:rounded-3xl md:p-5">
                <span aria-hidden className="text-xl md:text-3xl">{icon}</span>
                <span>
                  <span className="block text-sm font-semibold md:text-lg">{title}</span>
                  <span className="block text-xs text-white/70 md:text-sm">{text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
