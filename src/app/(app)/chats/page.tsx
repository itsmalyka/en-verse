import type { Metadata } from "next";

export const metadata: Metadata = { title: "Chats · EN-verse" };

// On desktop this fills the right side until a chat is picked. Phones show only the list.
export default function ChatsPage() {
  return <p className="m-auto p-6 text-center text-white/60">Pick a chat, or search for someone to message.</p>;
}
