import type { AlbumTheme } from "@/lib/album-themes";

// Positions come from the index, so server and browser draw the same thing.
const spread = (i: number, step: number) => (i * step) % 100;

/** The themed backdrop with its slowly moving shapes. */
export function Backdrop({ theme, opacity }: { theme: Pick<AlbumTheme, "colors" | "accent" | "glyphs" | "motion">; opacity: number }) {
  return (
    <div
      aria-hidden
      className="album-fade pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      style={{ opacity, background: `linear-gradient(${theme.colors[0]}, ${theme.colors[1]})`, color: theme.accent }}
    >
      {Array.from({ length: 16 }, (_, i) => (
        <span
          key={i}
          className={`particle particle-${theme.motion}`}
          style={{
            left: `${spread(i, 37)}%`,
            top: `${spread(i, 61)}%`,
            fontSize: `${0.8 + (i % 4) * 0.45}rem`,
            animationDuration: `${7 + (i % 5) * 2}s`,
            animationDelay: `${-i * 0.9}s`,
          }}
        >
          {theme.glyphs[i % theme.glyphs.length]}
        </span>
      ))}
    </div>
  );
}

/** Shapes flying out of the card, and the album's stamp, after a right swipe. */
export function Burst({ theme }: { theme: AlbumTheme }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center" style={{ color: theme.accent }}>
      {Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const reach = 90 + (i % 3) * 30;
        return (
          <span
            key={i}
            className="burst absolute text-2xl"
            style={{ "--x": `${Math.round(Math.cos(angle) * reach)}px`, "--y": `${Math.round(Math.sin(angle) * reach)}px` } as React.CSSProperties}
          >
            {theme.glyphs[i % theme.glyphs.length]}
          </span>
        );
      })}
      <span className="stamp whitespace-nowrap rounded-xl border-2 bg-black/70 px-3 py-1.5 text-lg font-bold" style={{ borderColor: theme.accent }}>
        {theme.moment}
      </span>
    </div>
  );
}
