import Image from "next/image";

// The sunset room behind every signed-in screen.
export default function Screen({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-1 items-center justify-center px-4 py-6 font-sans text-white">
      <Image src="/assets/backgrounds/login.png" alt="" fill preload className="-z-10 object-cover" />
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#14082e]/55 p-5 backdrop-blur-xl sm:p-7">
        {children}
      </div>
    </main>
  );
}
