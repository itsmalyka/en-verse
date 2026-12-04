import type { Metadata } from "next";
import { Suspense } from "react";
import Conversation from "@/components/chat/conversation";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Chat · EN-verse" };

export default function ChatPage({ params }: PageProps<"/chats/[id]">) {
  return (
    <Suspense fallback={<p className="m-auto">Opening chat…</p>}>
      <Open params={params} />
    </Suspense>
  );
}

async function Open({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { userId }] = await Promise.all([params, requireProfile()]);
  return <Conversation key={id} chatId={id} userId={userId} />;
}
