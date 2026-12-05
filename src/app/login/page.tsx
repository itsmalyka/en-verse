import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import Image from "next/image";
import SignInCard from "./sign-in-card";

const serif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Welcome · EN-verse",
  description: "A little universe for ENGENEs",
};

// Frosted, nearly invisible surface shared by every card on the screen.
const glass =
  "border border-white/15 bg-white/[.06] shadow-[0_8px_40px_rgba(10,4,40,.35)] backdrop-blur-xl";

export default function LoginPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-1 flex-col items-center justify-between gap-3 overflow-hidden bg-[#0b0726] px-6 py-3 sm:gap-8 sm:px-5 sm:py-6 landscape-phone:gap-3 landscape-phone:py-3 keyboard-open:justify-center font-sans text-white">
      <Image
        src="/assets/backgrounds/login.png"
        alt=""
        fill
        preload
        className="-z-10 object-cover"
      />

      {/* logo.png is a 900px square with wide empty margins; this box crops to the artwork. */}
      <header className="relative aspect-[2/1] w-32 shrink-0 overflow-hidden sm:w-56 landscape-phone:w-28 keyboard-open:w-24">
        <Image
          src="/assets/logo/logo.png"
          alt="en-verse"
          width={900}
          height={900}
          loading="eager"
          className="absolute -top-[96%] -left-[25%] w-[150%] max-w-none"
        />
      </header>

      <div className="grid w-full max-w-5xl items-center gap-3 max-sm:max-w-xs sm:gap-6 lg:grid-cols-[1.2fr_1fr] landscape-phone:grid-cols-2 landscape-phone:gap-4">
        <section className={`${glass} float rounded-3xl p-4 sm:rounded-[2rem] sm:p-12 lg:-rotate-2 landscape-phone:p-5 keyboard-open:hidden`}>
          <p className="text-[.6rem] uppercase tracking-[.14em] sm:text-xs sm:tracking-[.25em] text-pink-200">
            A little universe for ENGENEs
          </p>
          <h1 className={`${serif.className} mt-2 text-[clamp(1.75rem,8.5vw,2.25rem)] leading-[1.05] sm:mt-5 sm:text-7xl landscape-phone:mt-3 landscape-phone:text-4xl`}>
            Your people.
            <br />
            Your universe.
            <br />
            <em className="bg-gradient-to-r from-pink-300 via-violet-300 to-cyan-200 bg-clip-text pr-2 text-transparent">
              Your ENHYPEN.
            </em>
          </h1>
        </section>

        <SignInCard glass={glass} />
      </div>

      <footer className={`${glass} rounded-full px-3 py-1 text-[.65rem] text-white/70 sm:px-4 sm:py-1.5 sm:text-xs keyboard-open:hidden`}>
        Concept: welcome / sign-in screen
      </footer>
    </main>
  );
}
