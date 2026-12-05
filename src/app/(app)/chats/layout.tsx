import { Suspense } from "react";
import ChatPanes from "@/components/chat/panes";
import LoungeBackground from "@/components/lounge-background";
import { requireProfile } from "@/lib/session";

export default function ChatsLayout({ children }: LayoutProps<"/chats">) {
  return (
    <>
      <LoungeBackground />
      <Suspense fallback={<p className="p-6">Loading chats…</p>}>
        <Panes>{children}</Panes>
      </Suspense>
    </>
  );
}

async function Panes({ children }: { children: React.ReactNode }) {
  const { userId } = await requireProfile();
  return <ChatPanes userId={userId}>{children}</ChatPanes>;
}
