import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import "./gifts.css";
import JayGift from "./jay-gp";
import SunooGift from "./sunoo-pb";
import { GiftSong, useSong } from "./gift-song";
import JungwonGift from "./jungwon-jar";
import SunghoonGift from "./sunghoon-gift";
import HeeseungGift from "./heeseung-arcade";
import NikiGift from "./niki-school";

type Gift = {
  name: string;
  /** The ribbon and the glow of the bubble: a jewel colour for each member. */
  color: string;
  /** How tall the box is: the lid's height in the drawing (smaller is taller). */
  lid: number;
  /** A file in public/assets/gifticons. Until there is one, the tag shows the initial. */
  photo?: string;
};

const GIFTS: Gift[] = [
  { name: "Jungwon", color: "#8b5cf6", lid: 30, photo: "won1.jpeg" },
  { name: "Heeseung", color: "#dc2626", lid: 22 },
  { name: "Jay", color: "#d97706", lid: 30, photo: "jay1.jpeg" },
  { name: "Jake", color: "#0ea5e9", lid: 16, photo: "jake1.jpeg" },
  { name: "Sunghoon", color: "#10b981", lid: 30, photo: "hoon1.jpeg" },
  { name: "Sunoo", color: "#e11d73", lid: 24, photo: "sunoo1.jpeg" },
  { name: "Ni-ki", color: "#ea580c", lid: 30, photo: "niki1.jpeg" },
];

// Jake's playlist, opened in a new tab.
const PLAYLIST =
  "https://open.spotify.com/playlist/6oKxf10WjzGU3L0FHVUTTL?si=4b1f881015734c0b&pt=8c5173ebd44a9c426831255ebd6a327c";

// A table of wrapped gifts, one from each member. every member's is ready.
export default function GiftTable({ onClose }: { onClose: () => void }) {
  const [opening, setOpening] = useState<Gift | null>(null);
  const [waiting, setWaiting] = useState<string | null>(null);

  // The party song drops to 35% in the gift room. Each gift's own song is left as it is.
  useEffect(() => {
    const party = document.querySelector<HTMLAudioElement>("audio.party-song");
    if (!party) return;
    party.volume = 0.35;
    return () => {
      party.volume = 1;
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (opening) setOpening(null);
      else onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opening, onClose]);

  function pick(gift: Gift) {
    if (gift.name === "Jake" || gift.name === "Jay" || gift.name === "Sunoo" || gift.name === "Jungwon" || gift.name === "Sunghoon" || gift.name === "Heeseung" || gift.name === "Ni-ki") {
      setWaiting(null);
      setOpening(gift);
    } else {
      // Shaken, but not yet ready to open.
      setWaiting(gift.name);
    }
  }

  return (
    <div className="gifts" role="dialog" aria-modal="true" aria-labelledby="gifts-title">
      {!opening && (
        <button type="button" className="gifts-back" onClick={onClose}>
          ← Back to the party
        </button>
      )}

      <Room />
      <Balloons />
      <Hangings />
      <h2 id="gifts-title" className="sr-only">
        Happy Birthday Mercy. Gifts, just for you
      </h2>

      <div className="gifts-table">
        <div className="cloth" aria-hidden>
          <div className="cloth-top" />
          <div className="cloth-front" />
        </div>
        <Petals />
        <Candelabra />
        <Goblets />

        <ul className="gifts-row">
          {GIFTS.map((gift, i) => (
            <li key={gift.name} style={{ "--tilt": `${[-3, 2, -2, 3, -3, 2, -2][i]}deg` } as CSSProperties}>
              <button
                type="button"
                className={waiting === gift.name ? "is-shaking" : ""}
                onClick={() => pick(gift)}
                onAnimationEnd={() => setWaiting(null)}
                aria-label={`${gift.name}'s gift`}
              >
                <span className="tag" style={{ borderColor: gift.color, color: gift.color }}>
                  {gift.photo ? <Image src={`/assets/gifticons/${gift.photo}`} alt="" fill sizes="56px" /> : gift.name[0]}
                </span>
                <GiftBox color={gift.color} lid={gift.lid} />
                <span className="gift-name">{gift.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className="gifts-hint" aria-live="polite">
        {waiting ? `${waiting} is still wrapping this one 🥀` : "Tap a gift to open it"}
      </p>

      {opening && <Unwrap gift={opening} onClose={() => setOpening(null)} />}
    </div>
  );
}

// ---------- The room ----------

// A gothic window with the moon, velvet curtains and candle-lit walls.
function Room() {
  return (
    <div className="room-back" aria-hidden>
      <div className="window-arch">
        <div className="window-moon" />
      </div>
      <div className="curtain curtain-left" />
      <div className="curtain curtain-right" />
      <div className="gifts-lights">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${-((i * 7) % 14) / 5}s` }} />
        ))}
      </div>
    </div>
  );
}

// A point on a curve that sags in the middle, for hanging things along it.
function sag(t: number, [x0, y0]: number[], [x1, y1]: number[], [x2, y2]: number[]) {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
}

const GARLAND = [[-30, 24], [400, 128], [830, 24]];
const BANNER = [[40, 64], [400, 204], [760, 64]];

function Rose({ x, y, size, fill }: { x: number; y: number; size: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={size} fill={fill} />
      <path d={`M0 ${-size * 0.7} a${size * 0.7} ${size * 0.7} 0 1 1 ${-size * 0.2} ${size * 0.5} a${size * 0.4} ${size * 0.4} 0 1 1 ${size * 0.25} ${-size * 0.3}`} fill="none" stroke="#00000066" strokeWidth="1.4" />
      <path d={`M${-size * 0.6} ${-size * 0.2} q${size * 0.3} ${-size * 0.7} ${size * 0.9} ${-size * 0.4}`} stroke="#ffffff33" strokeWidth="1.5" fill="none" />
    </g>
  );
}

function HangingBat({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <g transform={`translate(${x - 20} ${y})`}>
      <g className="swing" style={{ animationDelay: `${delay}s` }}>
        <path d="M20 0 V12" stroke="#15090f" strokeWidth="1.5" />
        <path d="M14 22 Q-2 34 5 50 Q13 42 15 36Z M26 22 Q42 34 35 50 Q27 42 25 36Z" fill="#07030a" />
        <ellipse cx="20" cy="31" rx="6.5" ry="11" fill="#0b050d" />
        <circle cx="20" cy="19" r="5.5" fill="#0b050d" />
        <path d="M15.5 16 L14 9 L19 14Z M24.5 16 L26 9 L21 14Z" fill="#0b050d" />
        <circle cx="18" cy="19" r="1" fill="#ff2a3a" />
        <circle cx="22" cy="19" r="1" fill="#ff2a3a" />
      </g>
    </g>
  );
}

// The garland of black roses and ivy, the banner, ribbons, and bats hanging from it.
function Hangings() {
  const leaves = Array.from({ length: 34 }, (_, i) => {
    const [x, y] = sag(i / 33, GARLAND[0], GARLAND[1], GARLAND[2]);
    return { x, y: y + (i % 2 ? 6 : -4), turn: (i % 2 ? 28 : -32) + (i % 5) * 6 };
  });
  const roses = Array.from({ length: 9 }, (_, i) => {
    const [x, y] = sag((i + 0.5) / 9, GARLAND[0], GARLAND[1], GARLAND[2]);
    return { x, y, red: i % 3 === 1 };
  });
  const bats = [0.2, 0.5, 0.8].map((t, i) => {
    const [x, y] = sag(t, GARLAND[0], GARLAND[1], GARLAND[2]);
    return { x, y: y + 4, delay: -i * 1.1 };
  });

  return (
    <div className="hangings" aria-hidden>
      <svg viewBox="0 0 800 230" preserveAspectRatio="xMidYMin slice">
        <defs>
          <linearGradient id="gold-edge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8a6a25" />
            <stop offset="0.5" stopColor="#f3d98b" />
            <stop offset="1" stopColor="#8a6a25" />
          </linearGradient>
        </defs>

        {/* Ribbons hanging from the corners. */}
        {[
          { x: 70, color: "#9b111e", delay: 0 },
          { x: 94, color: "#1a0a14", delay: -0.8 },
          { x: 706, color: "#1a0a14", delay: -0.4 },
          { x: 730, color: "#9b111e", delay: -1.2 },
        ].map(({ x, color, delay }) => (
          <path
            key={x}
            className="dangle"
            style={{ animationDelay: `${delay}s` }}
            d={`M${x} 30 q10 22 0 44 t0 44 t0 40`}
            stroke={color}
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
          />
        ))}

        {/* The banner, drawn first so the garland lies over its top. */}
        <path id="banner-path" d={`M${BANNER[0]} Q${BANNER[1]} ${BANNER[2]}`} fill="none" stroke="url(#gold-edge)" strokeWidth="38" strokeLinecap="butt" />
        <path d={`M${BANNER[0]} Q${BANNER[1]} ${BANNER[2]}`} fill="none" stroke="#0e050b" strokeWidth="33" strokeLinecap="butt" />
        <path d="M40 46 L18 64 L40 82Z M760 46 L782 64 L760 82Z" fill="#0e050b" stroke="#d9b45a" strokeWidth="2" />
        <text fill="#f6dc94" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="27" letterSpacing="5" textAnchor="middle" style={{ textShadow: "0 0 8px #d9b45a" }}>
          <textPath href="#banner-path" startOffset="50%" dy="9">
            HAPPY BIRTHDAY MERCY
          </textPath>
        </text>

        {bats.map((bat) => <HangingBat key={bat.x} {...bat} />)}

        {/* Ivy and black roses along the swag. */}
        <path d={`M${GARLAND[0]} Q${GARLAND[1]} ${GARLAND[2]}`} fill="none" stroke="#0b1a10" strokeWidth="9" strokeLinecap="round" />
        {leaves.map((leaf, i) => (
          <path
            key={i}
            transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.turn})`}
            d="M0 0 C6 -9 16 -9 22 0 C16 9 6 9 0 0Z"
            fill={i % 3 ? "#123420" : "#0a1f13"}
            stroke="#04120a"
          />
        ))}
        {roses.map((rose) => (
          <Rose key={rose.x} x={rose.x} y={rose.y} size={13} fill={rose.red ? "#8f0f1d" : "#1a0b14"} />
        ))}
      </svg>
    </div>
  );
}

const BALLOONS = [
  { side: "left", offset: "2%", top: "22%", color: "#0c0509", shine: "#ffffff55", delay: 0 },
  { side: "left", offset: "11%", top: "30%", color: "#8f0f1d", shine: "#ffb4b4aa", delay: -1.3 },
  { side: "right", offset: "3%", top: "24%", color: "#4a0d2e", shine: "#ffc2e6aa", delay: -0.6 },
  { side: "right", offset: "12%", top: "32%", color: "#0c0509", shine: "#ffffff55", delay: -2 },
] as const;

function Balloons() {
  return (
    <div className="balloons" aria-hidden>
      {BALLOONS.map((balloon, i) => (
        <svg
          key={i}
          viewBox="0 0 60 150"
          style={{ [balloon.side]: balloon.offset, top: balloon.top, animationDelay: `${balloon.delay}s` } as CSSProperties}
        >
          <path d="M30 70 Q24 100 34 124 T30 150" stroke="#c9a24a" strokeWidth="1.2" fill="none" />
          <path d="M30 66 C6 66 2 42 6 28 C10 10 22 2 30 2 C38 2 50 10 54 28 C58 42 54 66 30 66Z" fill={balloon.color} />
          <path d="M24 68 L30 62 L36 68Z" fill={balloon.color} />
          <ellipse cx="19" cy="22" rx="5" ry="9" transform="rotate(20 19 22)" fill={balloon.shine} />
          <path
            transform="translate(14 28) scale(0.32)"
            d="M50 14 L54 8 L56 16 Q75 0 100 6 Q86 12 86 26 Q76 18 70 28 Q62 22 56 30 L50 36 L44 30 Q38 22 30 28 Q24 18 14 26 Q14 12 0 6 Q25 0 44 16 L46 8Z"
            fill="#ffffff22"
          />
        </svg>
      ))}
    </div>
  );
}

// Scattered on the cloth, set by index so the server and browser agree.
function Petals() {
  return (
    <div className="petals" aria-hidden>
      {Array.from({ length: 22 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37 + 8) % 96}%`,
            top: `${28 + ((i * 53) % 55)}%`,
            rotate: `${(i * 67) % 360}deg`,
            scale: `${0.7 + ((i * 13) % 6) / 10}`,
            background: i % 4 ? "#9b111e" : "#5a0a16",
          }}
        />
      ))}
    </div>
  );
}

function Candelabra() {
  return (
    <svg className="candelabra" viewBox="0 0 120 170" aria-hidden>
      <defs>
        <linearGradient id="brass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6b4e16" />
          <stop offset="0.45" stopColor="#f5dc92" />
          <stop offset="1" stopColor="#6b4e16" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="164" rx="34" ry="6" fill="#0008" />
      <path d="M40 162 Q60 150 80 162 Z M54 160 V70 H66 V160Z" fill="url(#brass)" />
      <ellipse cx="60" cy="118" rx="9" ry="5" fill="url(#brass)" />
      <path d="M12 56 Q14 100 60 100 Q106 100 108 56" stroke="url(#brass)" strokeWidth="5" fill="none" strokeLinecap="round" />
      {[12, 60, 108].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 8} 58 h16 l-3 10 h-10Z`} fill="url(#brass)" />
          <rect x={x - 4} y={i === 1 ? 20 : 30} width="8" height={i === 1 ? 40 : 30} rx="1.5" fill="#efe1c8" />
          <path className="flame-svg" style={{ animationDelay: `${-i * 0.2}s` }} d={`M${x} ${i === 1 ? 4 : 14} C${x + 6} ${i === 1 ? 12 : 22} ${x + 5} ${i === 1 ? 20 : 30} ${x} ${i === 1 ? 20 : 30} C${x - 5} ${i === 1 ? 20 : 30} ${x - 6} ${i === 1 ? 12 : 22} ${x} ${i === 1 ? 4 : 14}Z`} fill="#ffd36a" />
        </g>
      ))}
      <circle cx="60" cy="20" r="34" fill="#ff9a2e22" />
    </svg>
  );
}

function Goblets() {
  return (
    <svg className="goblets" viewBox="0 0 120 120" aria-hidden>
      <defs>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff55" />
          <stop offset="0.3" stopColor="#ffffff12" />
          <stop offset="1" stopColor="#ffffff33" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="114" rx="50" ry="5" fill="#0008" />
      {[28, 86].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i ? 12 : 0})`}>
          <path d="M-18 8 Q-18 46 0 52 Q18 46 18 8Z" fill="url(#glass)" stroke="#ffffff66" />
          <path d="M-17 22 Q-16 46 0 51 Q16 46 17 22 Q0 28 -17 22Z" fill="#7a0a18" />
          <ellipse cx="0" cy="22" rx="17" ry="3" fill="#b3182a" />
          <path d="M0 52 V90 M-14 92 Q0 86 14 92Z" stroke="#ffffff66" strokeWidth="3" fill="#ffffff22" />
          <path d="M-11 12 q-2 14 3 28" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" fill="none" />
        </g>
      ))}
    </svg>
  );
}

// ---------- The gifts ----------

// Black satin with gold trim, a jewel-coloured ribbon and a wax seal.
export function GiftBox({ color, lid, big }: { color: string; lid: number; big?: boolean }) {
  const id = color.slice(1);
  const top = lid + 14;
  const height = 92 - top;
  return (
    <svg viewBox="0 0 100 100" className={`giftbox ${big ? "is-big" : ""}`} aria-hidden>
      <defs>
        <linearGradient id={`sheen-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.5" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`satin-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={color} />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="1" stopColor={color} />
        </linearGradient>
        <pattern id={`damask-${id}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M5 1 L8 5 L5 9 L2 5Z" fill="#ffffff10" />
          <circle cx="0" cy="0" r="1" fill="#d9b45a33" />
        </pattern>
      </defs>
      <ellipse cx="50" cy="94" rx="42" ry="5" fill="#0008" />
      <g>
        <rect x="14" y={top} width="72" height={height} rx="3" fill="#130810" />
        <rect x="14" y={top} width="72" height={height} rx="3" fill={`url(#damask-${id})`} />
        <rect x="14" y={top} width="72" height={height} rx="3" fill={`url(#sheen-${id})`} />
        <rect x="14.5" y={top + 0.5} width="71" height={height - 1} rx="2.6" fill="none" stroke="#d9b45a" strokeOpacity="0.55" strokeWidth="0.8" />
        {/* The ribbon crosses the box both ways. */}
        <rect x="44" y={top} width="12" height={height} fill={`url(#satin-${id})`} />
        <rect x="14" y={top + height * 0.45} width="72" height="7" fill={`url(#satin-${id})`} opacity="0.9" />
      </g>
      <g className="lid">
        <rect x="9" y={lid} width="82" height="18" rx="3" fill="#0d060c" />
        <rect x="9" y={lid} width="82" height="18" rx="3" fill={`url(#damask-${id})`} />
        <rect x="9" y={lid} width="82" height="18" rx="3" fill={`url(#sheen-${id})`} />
        <rect x="9.5" y={lid + 0.5} width="81" height="17" rx="2.6" fill="none" stroke="#d9b45a" strokeWidth="1" />
        <rect x="9" y={lid + 13} width="82" height="5" rx="2" fill="#00000066" />
        <rect x="44" y={lid} width="12" height="18" fill={`url(#satin-${id})`} />
        <g className="bow" stroke="#00000055" strokeWidth="0.8">
          <path d={`M50 ${lid} C30 ${lid - 22} 12 ${lid - 8} 28 ${lid + 1} C36 ${lid + 4} 46 ${lid + 2} 50 ${lid}Z`} fill={`url(#satin-${id})`} />
          <path d={`M50 ${lid} C70 ${lid - 22} 88 ${lid - 8} 72 ${lid + 1} C64 ${lid + 4} 54 ${lid + 2} 50 ${lid}Z`} fill={`url(#satin-${id})`} />
          <path d={`M47 ${lid + 1} L38 ${lid + 17} L45 ${lid + 14} L48 ${lid + 19}Z M53 ${lid + 1} L62 ${lid + 17} L55 ${lid + 14} L52 ${lid + 19}Z`} fill={color} />
        </g>
        {/* The wax seal, stamped with a bat. */}
        <g className="seal">
          <path d={`M50 ${lid - 6.5} C56 ${lid - 7} 58 ${lid - 2} 57 ${lid + 1.5} C58 ${lid + 5} 54 ${lid + 8} 50 ${lid + 7.5} C45 ${lid + 8} 42 ${lid + 5} 43 ${lid + 1} C42 ${lid - 3} 45 ${lid - 7} 50 ${lid - 6.5}Z`} fill="#8b0f1c" stroke="#4a0610" strokeWidth="0.7" />
          <ellipse cx="47" cy={lid - 3.5} rx="2.6" ry="1.2" fill="#ffffff55" />
          <path transform={`translate(44.4 ${lid - 2.6}) scale(0.115)`} fill="#ffb4bc" d="M50 14 L54 8 L56 16 Q75 0 100 6 Q86 12 86 26 Q76 18 70 28 Q62 22 56 30 L50 36 L44 30 Q38 22 30 28 Q24 18 14 26 Q14 12 0 6 Q25 0 44 16 L46 8Z" />
        </g>
      </g>
    </svg>
  );
}

const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const reach = 90 + ((i * 37) % 60);
  return { x: Math.round(Math.cos(angle) * reach), y: Math.round(Math.sin(angle) * reach - 40) };
});

// The gift opening: lid off, light, sparkles, and then what is inside.
function Unwrap({ gift, onClose }: { gift: Gift; onClose: () => void }) {
  const [inside, setInside] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setInside(true), 2200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="unwrap">
      <div className="unwrap-dim" onClick={inside ? onClose : undefined} />
      {!inside ? (
        <div className="opening">
          <div className="beam" aria-hidden />
          <GiftBox color={gift.color} lid={gift.lid} big />
          {SPARKS.map((spark, i) => (
            <span
              key={i}
              className="spark"
              aria-hidden
              style={{ "--x": `${spark.x}px`, "--y": `${spark.y}px`, animationDelay: `${0.9 + (i % 4) * 0.06}s` } as CSSProperties}
            />
          ))}
        </div>
      ) : (
        gift.name === "Jay" ? (
          <JayGift onClose={onClose} />
        ) : gift.name === "Sunoo" ? (
          <SunooGift onClose={onClose} />
        ) : gift.name === "Sunghoon" ? (
          <SunghoonGift onClose={onClose} />
        ) : gift.name === "Ni-ki" ? (
          <NikiGift onClose={onClose} />
        ) : gift.name === "Heeseung" ? (
          <HeeseungGift onClose={onClose} />
        ) : gift.name === "Jungwon" ? (
          <JungwonGift onClose={onClose} />
        ) : (
          <JakesGift onClose={onClose} />
        )
      )}
    </div>
  );
}

function JakesGift({ onClose }: { onClose: () => void }) {
  const song = useSong("/assets/audios/sleeptight.mp3");
  return (
    <div className="reveal">
      <GiftSong song={song} className="reveal-sound" />
      <RecordPlayer />
      <article className="note-card">
        <strong>From Jake</strong>
        <p>
          Jake spent a long time putting this mixtape together, just for you. Every song on it is one of his favourites,
          the kind he plays when he wants the day to feel a little softer. 🎶
        </p>
        <p>Put your feet up, let it play, and open it on Spotify whenever you&apos;re ready.</p>
        <a href={PLAYLIST} target="_blank" rel="noopener noreferrer" className="play">
          ▶ Open the playlist on Spotify
        </a>
      </article>
      <button type="button" className="reveal-close" autoFocus onClick={onClose}>
        Back to the table
      </button>
    </div>
  );
}

// A wooden turntable seen from slightly above: the record turns and the tonearm rests on it.
function RecordPlayer() {
  return (
    <div className="turntable">
      <svg viewBox="0 0 320 236" role="img" aria-label="A record player with a spinning record">
        <defs>
          <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a5430" />
            <stop offset="0.5" stopColor="#6a3a1d" />
            <stop offset="1" stopColor="#3c1d0d" />
          </linearGradient>
          <linearGradient id="wood-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a2512" />
            <stop offset="1" stopColor="#22100a" />
          </linearGradient>
          <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f2f3f7" />
            <stop offset="0.5" stopColor="#8b8e99" />
            <stop offset="1" stopColor="#3f4048" />
          </linearGradient>
          <radialGradient id="platter" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0.8" stopColor="#33343b" />
            <stop offset="1" stopColor="#7a7d88" />
          </radialGradient>
          <pattern id="grain" width="8" height="5" patternUnits="userSpaceOnUse">
            <path d="M0 1.5 Q4 0 8 1.5 M0 4 Q4 2.8 8 4" stroke="#00000033" strokeWidth="0.7" fill="none" />
          </pattern>
        </defs>

        <ellipse cx="160" cy="226" rx="140" ry="8" fill="#000a" />
        {/* The wooden case: the top face, then the front. */}
        <path d="M34 36 H286 L308 178 H12Z" fill="url(#wood)" />
        <path d="M34 36 H286 L308 178 H12Z" fill="url(#grain)" />
        <path d="M34 36 H286 L308 178 H12Z" fill="none" stroke="#c98b55" strokeOpacity="0.5" strokeWidth="1.5" />
        <rect x="12" y="178" width="296" height="38" rx="5" fill="url(#wood-front)" />
        <rect x="12" y="178" width="296" height="38" rx="5" fill="url(#grain)" />
        <path d="M12 180 H308" stroke="#c98b55" strokeOpacity="0.6" strokeWidth="2" />
        <rect x="26" y="214" width="26" height="9" rx="3" fill="#151515" />
        <rect x="268" y="214" width="26" height="9" rx="3" fill="#151515" />
        {/* The dark panel the platter sits in. */}
        <path d="M50 47 H270 L288 168 H32Z" fill="#150c0a" />
        <path d="M50 47 H270 L288 168 H32Z" fill="none" stroke="#000" strokeWidth="2" />

        {/* The platter and the record, flattened to look at them from above. */}
        <g transform="translate(150 112) scale(1 0.42)">
          <circle r="104" fill="#000" opacity="0.5" transform="translate(0 10)" />
          <circle r="102" fill="url(#platter)" />
          <g className="spin">
            <circle r="94" fill="#060606" />
            {[88, 82, 76, 70, 64, 58, 52, 46, 40, 36].map((r, i) => (
              <circle key={r} r={r} fill="none" stroke={i % 2 ? "#ffffff14" : "#00000099"} strokeWidth="1.3" />
            ))}
            <circle r="30" fill="#8a0f1f" />
            <circle r="30" fill="none" stroke="#e6c46b" strokeWidth="1.5" />
            <circle r="25" fill="none" stroke="#e6c46b" strokeOpacity="0.5" strokeWidth="0.8" />
            <text y="-9" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="Georgia, serif" fill="#fbe9b8">PLAYLIST</text>
            <text y="10" textAnchor="middle" fontSize="11" fontWeight="700" fontStyle="italic" fontFamily="Georgia, serif" fill="#fbe9b8">Jake</text>
            <path d="M-6 22 h12" stroke="#fbe9b8" strokeWidth="1" />
            <circle cx="22" cy="-62" r="3" fill="#ffffff22" />
          </g>
          {/* Light across the grooves, which stays still while the record turns. */}
          <path d="M0 0 L78 -52 A94 94 0 0 1 94 -10Z" fill="#fff" opacity="0.11" />
          <path d="M0 0 L-78 52 A94 94 0 0 1 -94 10Z" fill="#fff" opacity="0.11" />
          <circle r="4" fill="url(#metal)" />
        </g>

        {/* The tonearm: pivot and counterweight at the back, the stylus on the record. */}
        <g className="tonearm">
          <ellipse cx="262" cy="62" rx="20" ry="11" fill="url(#metal)" stroke="#2a2b31" />
          <ellipse cx="262" cy="59" rx="9" ry="5" fill="#2a2b31" />
          <rect x="268" y="40" width="22" height="14" rx="4" transform="rotate(-18 268 40)" fill="#1c1d22" stroke="#6b6d78" />
          <path d="M262 60 L214 100 L192 112" stroke="url(#metal)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M262 60 L214 100 L192 112" stroke="#000" strokeOpacity="0.3" strokeWidth="1" fill="none" transform="translate(0 2)" />
          <rect x="176" y="106" width="22" height="9" rx="2" transform="rotate(30 187 110)" fill="#15161a" stroke="#8b8e99" />
          <path d="M182 116 l-3 6" stroke="#ddd" strokeWidth="1.5" />
        </g>

        {/* The controls on the front. */}
        {[46, 82].map((x) => (
          <g key={x}>
            <circle cx={x} cy="197" r="9" fill="url(#metal)" stroke="#20212a" />
            <path d={`M${x} 190 V197`} stroke="#222" strokeWidth="2" />
          </g>
        ))}
        <rect x="118" y="190" width="14" height="14" rx="3" fill="#2a2a30" stroke="#8b8e99" />
        <rect x="140" y="190" width="14" height="14" rx="3" fill="#2a2a30" stroke="#8b8e99" />
        <text x="196" y="201" fontSize="11" fontFamily="Georgia, serif" fill="#e6c46b">33⅓</text>
        <circle className="led" cx="284" cy="197" r="3.5" fill="#ff3b3b" />
      </svg>
      {["♪", "♫", "♪", "♬"].map((note, i) => (
        <span key={i} className="note" aria-hidden style={{ left: `${24 + i * 17}%`, animationDelay: `${i * 0.9}s` }}>
          {note}
        </span>
      ))}
    </div>
  );
}
