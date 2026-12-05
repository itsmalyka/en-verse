import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AppNav from "@/components/app-nav";
import { OnlineProvider } from "@/components/chat/presence";
import UnreadProvider from "@/components/chat/unread";
import { requireProfile } from "@/lib/session";

// The signed-in app: tabs at the bottom on phones, a sidebar on desktop.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <UnreadProvider>
      <OnlineProvider>
      <div className="relative isolate flex h-dvh flex-col-reverse overflow-hidden font-sans text-white md:flex-row">
        <Image src="/assets/backgrounds/login.png" alt="" fill preload className="-z-20 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[#14082e]/70" />
        <Suspense>
          <AppNav />
        </Suspense>
        <main className="min-h-0 min-w-0 flex-1">
          <Suspense fallback={<p className="p-6">Opening the lounge…</p>}>
            <Onboarded>{children}</Onboarded>
          </Suspense>
        </main>
      </div>
      </OnlineProvider>
    </UnreadProvider>
  );
}

// RLS protects the data; this only sends people to the right screen.
async function Onboarded({ children }: { children: React.ReactNode }) {
  const { onboarded } = await requireProfile();
  if (!onboarded) redirect("/welcome");
  return children;
}
