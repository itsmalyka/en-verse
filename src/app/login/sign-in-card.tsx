"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type AuthState } from "@/app/auth/actions";

const button =
  "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition hover:-translate-y-0.5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200 sm:gap-3 sm:rounded-2xl sm:px-5 sm:py-3.5 sm:text-base";

const field =
  "w-full rounded-xl border border-white/20 bg-white/[.06] px-4 py-2.5 text-base placeholder:text-sm placeholder:text-white/50 focus:border-pink-200 focus:outline-none sm:rounded-2xl sm:px-5 sm:py-3.5";

type Mode = "start" | "signup" | "signin";

export default function SignInCard({ glass }: { glass: string }) {
  const [mode, setMode] = useState<Mode>("start");
  // Carried over when an existing account sends someone to sign in.
  const [email, setEmail] = useState("");

  return (
    <div className="flex flex-col gap-2.5 sm:gap-4 lg:translate-y-8 lg:rotate-1 landscape-phone:gap-2">
      <section className={`${glass} float-late flex flex-col gap-2 rounded-3xl p-3 sm:gap-3 sm:rounded-[2rem] sm:p-8 landscape-phone:p-3`}>
        {mode === "start" ? (
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`${button} bg-white text-[#1d1250] hover:bg-pink-50`}
          >
            <span aria-hidden>✉</span>
            Continue with email
          </button>
        ) : (
          // The key gives each mode its own fields and messages.
          <EmailForm key={mode} mode={mode} email={email} onSignIn={(known) => { setEmail(known); setMode("signin"); }} />
        )}
      </section>

      <p className={`${glass} self-center rounded-full px-4 py-1.5 text-xs text-white/85 sm:px-5 sm:py-2.5 sm:text-sm`}>
        {mode === "signin" ? "New here? " : "Already one of us? "}
        <button
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="text-pink-200 underline underline-offset-4 hover:text-white"
        >
          {mode === "signin" ? "Create an account." : "Welcome back."}
        </button>
      </p>
    </div>
  );
}

function EmailForm({ mode, email, onSignIn }: { mode: "signup" | "signin"; email: string; onSignIn: (email: string) => void }) {
  const isSignUp = mode === "signup";
  const [state, action, pending] = useActionState<AuthState, FormData>(
    isSignUp ? signUp : signIn,
    {},
  );

  if (state.message) {
    return (
      <p role="status" className="p-2 text-center text-sm">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-2 sm:gap-3">
      <input name="email" type="email" aria-label="Email address" placeholder="you@example.com" required autoComplete="email" autoFocus defaultValue={state.email ?? email} className={field} />
      <input name="password" type="password" aria-label="Password" placeholder={isSignUp ? "Password (8+ characters)" : "Password"} required minLength={isSignUp ? 8 : undefined} autoComplete={isSignUp ? "new-password" : "current-password"} className={field} />
      {state.error && (
        <p role="alert" className="px-1 text-sm text-pink-200">
          {state.error}
        </p>
      )}
      {state.exists && (
        <button type="button" onClick={() => onSignIn(state.email ?? "")} className={`${button} border border-pink-200/60`}>
          Sign in instead
        </button>
      )}
      <button type="submit" disabled={pending} className={`${button} bg-gradient-to-r from-pink-500 to-violet-500`}>
        {pending ? "One moment…" : isSignUp ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
