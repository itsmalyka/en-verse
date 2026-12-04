import { connection } from "next/server";
import { Suspense } from "react";
import {
  isSupabaseConfigured,
  supabaseKey,
  supabaseUrl,
} from "@/lib/supabase/env";

type Status = { ok: boolean; label: string; detail: string };

async function checkSupabase(): Promise<Status> {
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      label: "Not configured",
      detail:
        "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart the dev server.",
    };
  }

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
      cache: "no-store",
    });
    if (res.ok) {
      return {
        ok: true,
        label: "Connected",
        detail: `Reached ${new URL(supabaseUrl).host}`,
      };
    }
    return {
      ok: false,
      label: "Connection failed",
      detail: `Supabase responded with ${res.status}. Check the URL and key in .env.local.`,
    };
  } catch {
    return {
      ok: false,
      label: "Connection failed",
      detail: "Could not reach the Supabase URL in .env.local.",
    };
  }
}

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 px-6 font-sans dark:bg-black">
      <main className="w-full max-w-xl rounded-2xl border border-black/10 bg-white p-10 dark:border-white/15 dark:bg-zinc-950">
        <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Next.js + Supabase
        </h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Your project is running. Edit{" "}
          <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-sm dark:bg-white/[.08]">
            src/app/page.tsx
          </code>{" "}
          to start building.
        </p>

        <Suspense fallback={<p className="mt-8">Checking Supabase…</p>}>
          <SupabaseStatus />
        </Suspense>
      </main>
    </div>
  );
}

async function SupabaseStatus() {
  await connection();
  const status = await checkSupabase();

  return (
    <div className="mt-8 rounded-xl border border-black/10 p-5 dark:border-white/15">
      <div className="flex items-center gap-3">
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            status.ok ? "bg-emerald-500" : "bg-amber-500"
          }`}
        />
        <span className="font-medium text-black dark:text-zinc-50">
          Supabase: {status.label}
        </span>
      </div>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        {status.detail}
      </p>
    </div>
  );
}
