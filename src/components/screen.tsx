import Image from "next/image";

// The sunset room behind every signed-in screen.
export default function Screen({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-1 items-center justify-center px-3 py-3 font-sans sm:px-4 sm:py-6 text-white">
      <Image src="/assets/backgrounds/login.png" alt="" fill preload className="-z-10 object-cover" />
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#14082e]/55 p-4 backdrop-blur-xl has-[[data-bare]]:border-transparent has-[[data-bare]]:bg-transparent has-[[data-bare]]:backdrop-blur-none has-[[data-bare]]:[text-shadow:0_1px_8px_rgba(0,0,0,.75)] sm:p-7">
        {children}
      </div>
    </main>
  );
}
