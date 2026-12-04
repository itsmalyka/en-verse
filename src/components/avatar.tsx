import { supabaseUrl } from "@/lib/supabase/env";

// Original little creatures, drawn on a 100×100 grid.
const FACES: Record<string, { ears: React.ReactNode; fill: string }> = {
  cat: { fill: "#fcd9b6", ears: <path d="M22 48 24 16 46 30ZM78 48 76 16 54 30Z" /> },
  bunny: { fill: "#fbe4ef", ears: <><ellipse cx="37" cy="24" rx="8" ry="22" /><ellipse cx="63" cy="24" rx="8" ry="22" /></> },
  bear: { fill: "#d9a877", ears: <><circle cx="27" cy="32" r="12" /><circle cx="73" cy="32" r="12" /></> },
  fox: { fill: "#fb9a5b", ears: <path d="M18 52 18 14 46 32ZM82 52 82 14 54 32Z" /> },
  ghost: { fill: "#f5f3ff", ears: null },
  bat: { fill: "#a78bfa", ears: <path d="M24 46 4 22 40 32ZM76 46 96 22 60 32Z" /> },
};

const ACCESSORY: Record<string, React.ReactNode> = {
  // Worn over the circle: the band arches above it and the cups hug the sides.
  headphones: (
    <g>
      <path d="M3 52C3-24 97-24 97 52" fill="none" stroke="#312e81" strokeWidth="7" strokeLinecap="round" />
      <rect x="-6" y="40" width="16" height="30" rx="8" fill="#ec4899" />
      <rect x="90" y="40" width="16" height="30" rx="8" fill="#ec4899" />
    </g>
  ),
  stars: <path fill="#fbbf24" d="M18 20l3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM82 12l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM86 70l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />,
  // A pair of fangs on the bottom-right rim, tilted to follow the circle.
  fangs: (
    <g transform="rotate(-35 82 82)" strokeLinejoin="round">
      <path d="M67 74q15 7 30 0" fill="none" stroke="#be123c" strokeWidth="6" strokeLinecap="round" />
      <path d="M69 76 75 98 81 79ZM83 79 89 98 95 76Z" fill="#fff" stroke="#4c1d95" strokeWidth="2" />
    </g>
  ),
  bow: (
    <g fill="#f43f5e" transform="rotate(22 70 6)">
      <path d="M70 6 50-6v24ZM70 6 90-6v24Z" stroke="#f43f5e" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="70" cy="6" r="7" fill="#be123c" />
    </g>
  ),
};

export default function Avatar({
  avatar,
  accessory = "none",
  color,
  className = "size-24",
}: {
  avatar: string;
  accessory?: string;
  color: string;
  className?: string;
}) {
  const photo = avatar.startsWith("preset:") ? null : `${supabaseUrl}/storage/v1/object/public/avatars/${avatar}`;
  const face = FACES[avatar.slice(7)] ?? FACES.cat;

  return (
    <span className={`relative inline-block shrink-0 ${className}`}>
      <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
        <circle cx="50" cy="50" r="50" fill={color} />
        {!photo && (
          <g fill={face.fill}>
            {face.ears}
            <circle cx="50" cy="58" r="30" />
            <circle cx="40" cy="55" r="3.5" fill="#2e1065" />
            <circle cx="60" cy="55" r="3.5" fill="#2e1065" />
            <path d="M43 68q7 6 14 0" fill="none" stroke="#2e1065" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="32" cy="65" r="4" fill="#fb7185" opacity=".5" />
            <circle cx="68" cy="65" r="4" fill="#fb7185" opacity=".5" />
          </g>
        )}
      </svg>
      {photo && (
        // A plain img: small user uploads don't need the image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="absolute inset-[7%] size-[86%] rounded-full object-cover" />
      )}
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        {ACCESSORY[accessory]}
      </svg>
    </span>
  );
}
