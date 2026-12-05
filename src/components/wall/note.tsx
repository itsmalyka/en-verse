import { themeOf, type NoteStyle, type NoteTheme } from "@/lib/wall";
import { FONTS } from "./fonts";

/**
 * A pinned note. Album themes each look like a different object, and play their
 * own moment when `open`. `children` goes along the bottom.
 */
export default function Note({ note, image, open = false, flip = "STAY", sealed, children }: { note: NoteStyle; image?: string; open?: boolean; flip?: string; sealed?: string; children?: React.ReactNode }) {
  const theme = themeOf(note.theme);
  // A love letter stays closed until it's opened; `sealed` is what's written outside.
  if (sealed && theme?.key === "romance") return <Envelope body={note.body} label={sealed}>{children}</Envelope>;

  return (
    <article className={`relative isolate p-2.5 pt-5 ${theme ? `note-${theme.key}` : ""} ${open ? "note-open" : ""}`} style={{ color: theme?.ink ?? note.ink }}>
      {/* The paper is its own layer, so torn and scalloped edges don't cut the pin. */}
      <span aria-hidden className="note-paper absolute inset-0 -z-10 rounded-sm shadow-[0_6px_14px_rgba(0,0,0,0.25)]" style={{ backgroundColor: theme?.paper ?? note.paper }} />
      <Pin kind={theme?.pin} />
      {theme && <Decor theme={theme} />}
      {theme?.key === "vanish" && <Western />}
      {theme?.key === "orange-blood" && (
        <>
          <Blossoms className="-right-2 -top-2" />
          <Blossoms className="-bottom-2 -left-2 rotate-180" />
        </>
      )}
      {image && (
        // A plain img: uploads are already resized, and previews are blob URLs.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="Picture on this note" loading="lazy" className="note-image mb-1.5 max-h-64 w-full rounded-sm object-cover" />
      )}
      {note.body && (
        <p className={`note-body relative whitespace-pre-wrap break-words ${FONTS[note.font]?.className ?? ""}`}>{note.body}</p>
      )}
      {children}
      {open && theme && <Moment theme={theme} flip={flip} />}
    </article>
  );
}

function Pin({ kind }: { kind?: NoteTheme["pin"] }) {
  const place = "pointer-events-none absolute left-1/2 z-10 -translate-x-1/2";
  // A ribbon tying a little sprig of leaves.
  if (kind === "ribbon") return (
    <svg aria-hidden viewBox="0 0 40 24" className={`${place} -top-3 h-6 w-10`}>
      <path d="M20 11Q10 0 5 3q2 9 15 8ZM20 11Q30 0 35 3q-2 9-15 8Z" fill="#5f7f3a" />
      <path d="M20 11 8 7q-3 8 2 10ZM20 11l12-4q3 8-2 10ZM20 11l-5 12 4-3 2 3Z" fill="#f97316" />
      <circle cx="20" cy="11" r="3.5" fill="#c2410c" />
    </svg>
  );
  if (kind === "wax") return <span aria-hidden className={`${place} -top-2.5 flex size-6 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fb7185,#be123c_60%,#881337)] text-xs text-white shadow-md`}>♥</span>;
  if (kind === "safety") return <span aria-hidden className={`${place} -top-1.5 h-3 w-10 -rotate-6 rounded-full border-2 border-slate-300 shadow`} />;
  if (kind === "tape") return <span aria-hidden className={`${place} -top-2 h-4 w-14 rotate-3 bg-amber-100/70 shadow-sm`} />;
  if (kind === "thorn") return <span aria-hidden className={`${place} -top-2 h-5 w-2 rotate-12 bg-gradient-to-b from-zinc-300 to-zinc-900 [clip-path:polygon(0_0,100%_0,50%_100%)]`} />;
  return <span aria-hidden className={`${place} -top-1.5 size-3.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fda4af,#e11d48_55%,#881337)] shadow-[0_3px_3px_rgba(0,0,0,0.35)]`} />;
}

// What makes the note recognisable before it's read.
const DECOR: Record<string, [string, string]> = {
  "dark-blood": ["right-2 top-1.5 text-xs", "• •"],
  romance: ["right-1.5 top-1 text-sm", "✉"],
  dilemma: ["right-1.5 top-1 text-sm", "🎲"],
  answer: ["right-1.5 top-1 text-[0.6rem] font-bold", "◣◥ ANSWER"],
  manifesto: ["right-1.5 top-1 -rotate-6 border border-current px-1 text-[0.55rem] font-bold", "DECLARED"],
  memorabilia: ["right-2 top-0 text-base", "🌙"],
  vanish: ["right-1.5 top-1.5 rotate-6 border-2 border-red-800 px-1 text-[0.55rem] font-bold tracking-widest text-red-800", "WANTED"],
};

function Decor({ theme }: { theme: NoteTheme }) {
  if (!DECOR[theme.key]) return null;
  const [place, mark] = DECOR[theme.key];
  return <span aria-hidden className={`pointer-events-none absolute leading-none ${place}`}>{mark}</span>;
}

function Envelope({ body, label, children }: { body: string; label: string; children?: React.ReactNode }) {
  return (
    <article className="relative text-[#831843] drop-shadow-[0_6px_8px_rgba(0,0,0,0.25)]">
      <div className="relative aspect-[3/2] overflow-hidden rounded-t-md bg-[#f9a8d4]">
        <svg aria-hidden viewBox="0 0 90 60" preserveAspectRatio="none" className="absolute inset-0 size-full">
          {/* Side folds, bottom fold, then the closed flap on top. */}
          <path d="M0 0 45 34 0 60ZM90 0 45 34 90 60Z" fill="#f472b6" opacity=".45" />
          <path d="M0 60 45 27 90 60Z" fill="#fbcfe8" />
          <path d="M0 0H90L49 33q-4 3-8 0Z" fill="#fce7f3" stroke="#ec4899" strokeWidth=".6" />
        </svg>
        <span aria-hidden className="absolute left-1/2 top-[56%] flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fb7185,#be123c_60%,#881337)] text-sm text-white shadow-md">♥</span>
        <p aria-hidden className="absolute inset-x-1 bottom-1 truncate text-center text-xs font-semibold">{label}</p>
        {/* Still read out by screen readers. */}
        <p className="sr-only">{body}</p>
      </div>
      {children && <div className="rounded-b-md bg-[#fbcfe8] px-2 pb-1.5 [&>footer]:mt-0 [&>footer]:pt-1">{children}</div>}
    </article>
  );
}

/** Orange blossoms and leaves curling around a corner. */
function Blossoms({ className }: { className: string }) {
  const flower = (x: number, y: number, scale: number) => (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((angle) => <ellipse key={angle} cy="-6" rx="4" ry="6.5" transform={`rotate(${angle})`} fill="#fff" stroke="#f3c9a4" strokeWidth=".6" />)}
      <circle r="3" fill="#f59e0b" />
    </g>
  );
  return (
    <svg aria-hidden viewBox="0 0 56 48" className={`pointer-events-none absolute z-10 h-10 w-12 drop-shadow-sm ${className}`}>
      <path d="M4 8q30-2 44 36" fill="none" stroke="#5f7f3a" strokeWidth="1.5" />
      <path d="M12 9q4 12 14 8-3-11-14-8ZM42 29q-12-1-12 10 11 2 12-10Z" fill="#6f9142" />
      {flower(40, 15, 1.1)}
      {flower(24, 7, 0.65)}
      {flower(48, 36, 0.65)}
    </svg>
  );
}

/** A cowboy hat over the corner, and desert dunes along the bottom. */
function Western() {
  return (
    <>
      <svg aria-hidden viewBox="0 0 48 28" className="pointer-events-none absolute -left-2 -top-3 z-10 h-7 w-12 -rotate-12 drop-shadow">
        <path d="M2 18c8 10 36 10 44 0-4-1-7 1-11 1l-2-13c-2-6-6-2-9-2s-7-4-9 2l-2 13c-4 0-7-2-11-1Z" fill="#5b3716" />
        <path d="M13.6 15.5q10.400 3 20.800 0l.5 3.500q-11 3-21.800 0Z" fill="#2a1708" />
      </svg>
      <svg aria-hidden viewBox="0 0 100 24" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-8 w-full">
        <circle cx="72" cy="11" r="6" fill="#d9773a" opacity=".55" />
        <path d="M0 16q22-10 46 0t54-3v11H0Z" fill="#a9763f" opacity=".6" />
        <path d="M0 21q30-8 58 0t42-2v5H0Z" fill="#8a5a2b" opacity=".6" />
      </svg>
      <svg aria-hidden viewBox="0 0 20 28" className="pointer-events-none absolute bottom-1 right-2 -z-10 h-7 w-5" fill="none" stroke="#4d5b2a" strokeLinecap="round">
        <path d="M10 27V4" strokeWidth="5" />
        <path d="M10 18H5q-2 0-2-2v-5M10 14h5q2 0 2-2V8" strokeWidth="3.5" />
      </svg>
    </>
  );
}

/** The one-off animation for an opened note. Purely visual. */
function Moment({ theme, flip }: { theme: NoteTheme; flip: string }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {theme.key === "dark-blood" && [18, 52, 81].map((left, i) => <span key={left} className="drip" style={{ left: `${left}%`, animationDelay: `${i * 0.35}s` }} />)}
      {theme.key === "romance" && <span className="envelope" />}
      {theme.key === "orange-blood" && Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="petal" style={{ left: `${(i * 37) % 95}%`, animationDelay: `${(i % 7) * 0.18}s` }} />
      ))}
      {theme.key === "dilemma" && <span className="coin">{flip}</span>}
      {theme.key === "answer" && <span className="develop" />}
      {theme.key === "manifesto" && <span className="signal">📣</span>}
      {theme.key === "memorabilia" && <span className="page-corner" />}
      {theme.key === "vanish" && <><span className="redaction" /><span className="tumbleweed" /></>}
    </span>
  );
}
