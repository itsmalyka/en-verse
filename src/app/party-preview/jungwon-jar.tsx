import { useEffect, useState } from "react";
import { GiftSong, useSong } from "./gift-song";
import "./jungwon-jar.css";

// Sample notes for now. These get swapped for the real ones later.
const NOTES = [
  "You are doing better than you think you are.",
  "Rest is not a reward you have to earn. Take it anyway.",
  "The people around you are glad you exist.",
  "Your kindness is noticed, even when nobody says so.",
  "It's okay to be proud of yourself today.",
  "You don't have to be perfect to be loved.",
  "Your laugh makes any room feel warmer.",
  "Drink some water, then be proud of yourself again.",
  "Good things are on their way to you.",
  "Happy birthday, Mercy. We're so glad you're here.",
];

type Phase = "closed" | "opening" | "reading";

const HEART = "M0 -9 C-4 -20 -23 -17 -23 -3 C-23 10 -6 18 0 28 C6 18 23 10 23 -3 C23 -17 4 -20 0 -9Z";
// Three shades of pink for the note paper: light, rose and deeper pink.
const PAPERS = [
  { top: "#fff1f3", bottom: "#ffc9d3", edge: "#f9a8b8" },
  { top: "#ffd6e0", bottom: "#fb9bb4", edge: "#f4719a" },
  { top: "#ffb3c8", bottom: "#f06292", edge: "#e0457b" },
];
const PINKS = ["#d9344a", "#ef6b7b", "#f7b3bd", "#fde3e3", "#c1272d", "#f08aa0", "#e2506a"];

// Hearts packed to the brim, spread by index so every render is the same.
const HEARTS = Array.from({ length: 66 }, (_, i) => {
  const row = Math.floor(i / 6);
  const col = i % 6;
  return {
    x: 100 + col * 28 + (row % 2) * 14 + ((i * 7) % 9) - 4,
    y: 336 - row * 17 + ((i * 5) % 7) - 3,
    r: ((i * 37) % 70) - 35,
    s: 0.82 + ((i * 13) % 5) * 0.07,
    color: PINKS[(i * 3 + row) % PINKS.length],
  };
});

export default function JungwonGift({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [index, setIndex] = useState(0);
  const song = useSong(`/assets/audios/${encodeURIComponent("ILY Season.mp3")}`);

  // Jungwon's song plays while the gift is open.
  useEffect(() => {
    const audio = new Audio("/assets/audios/ILY%20Season.mp3");
    audio.loop = true;
    audio.volume = 0.6;
    audio.play().catch(() => {});
    const onVisibility = () => {
      if (document.hidden) audio.pause();
      else audio.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      audio.pause();
      audio.src = "";
    };
  }, []);

  // The lid flips off by itself, then the first note comes out.
  useEffect(() => {
    if (phase !== "opening") return;
    const timer = setTimeout(() => setPhase("reading"), 1500);
    return () => clearTimeout(timer);
  }, [phase]);

  const last = index === NOTES.length - 1;
  const paper = PAPERS[index % PAPERS.length];

  return (
    <div className="jj" data-phase={phase}>
      <button type="button" className="jj-exit" onClick={onClose}>
        Back to the table
      </button>
      <GiftSong song={song} className="jj-sound" />

      {phase === "closed" && (
        <div className="jj-intro">
          <p className="jj-kicker">From Jungwon</p>
          <h2>A jar of hearts</h2>
          <p className="jj-sub">Every heart holds something kind Jungwon wanted you to hear. Open the jar and read them one at a time.</p>
        </div>
      )}

      {phase === "reading" && (
        <div className="jj-note-wrap">
          <article className="jj-note" key={index} aria-live="polite">
            <span className="jj-roll" aria-hidden style={{ background: paper.edge }} />
            <div className="jj-paper">
              <svg viewBox="0 0 100 92" aria-hidden>
                <defs>
                  <linearGradient id="jj-paper" x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="0" stopColor={paper.top} />
                    <stop offset="1" stopColor={paper.bottom} />
                  </linearGradient>
                </defs>
                <path
                  d="M50 90 C20 66 2 48 2 28 C2 12 14 2 28 2 C38 2 46 8 50 16 C54 8 62 2 72 2 C86 2 98 12 98 28 C98 48 80 66 50 90Z"
                  fill="url(#jj-paper)"
                  stroke={paper.edge}
                  strokeWidth="1"
                />
              </svg>
              <div className="jj-words">
                <p className="jj-count">
                  {index + 1} / {NOTES.length}
                </p>
                <p className="jj-text">{NOTES[index]}</p>
                <p className="jj-sign">— Jungwon 💗</p>
              </div>
            </div>
          </article>
        </div>
      )}

      <button
        type="button"
        className="jj-jar"
        onClick={() => phase === "closed" && setPhase("opening")}
        aria-label={phase === "closed" ? "Open the jar" : "The jar of notes"}
        tabIndex={phase === "closed" ? 0 : -1}
      >
        <Jar open={phase !== "closed"} />
      </button>

      {phase === "closed" && (
        <button type="button" className="jj-open" autoFocus onClick={() => setPhase("opening")}>
          Open the jar
        </button>
      )}

      {phase === "reading" && (
        <div className="jj-actions">
          <button type="button" className="jj-open" autoFocus onClick={() => setIndex(last ? 0 : index + 1)}>
            {last ? "Reach into the jar again 💗" : "Take another note"}
          </button>
        </div>
      )}
    </div>
  );
}

function Jar({ open }: { open: boolean }) {
  return (
    <svg className={open ? "jj-svg is-open" : "jj-svg"} viewBox="0 -90 340 450" aria-hidden>
      <defs>
        <linearGradient id="jj-glass" x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff66" />
          <stop offset="0.2" stopColor="#ffffff14" />
          <stop offset="0.8" stopColor="#ffffff0c" />
          <stop offset="1" stopColor="#ffffff55" />
        </linearGradient>
        <linearGradient id="jj-cork" x1="0" x2="1">
          <stop offset="0" stopColor="#5e3a1d" />
          <stop offset="0.35" stopColor="#85572d" />
          <stop offset="0.7" stopColor="#6d4524" />
          <stop offset="1" stopColor="#4a2d15" />
        </linearGradient>
        <clipPath id="jj-inside">
          <path d="M92 128 L248 128 Q262 140 262 172 L262 322 Q262 340 244 340 L96 340 Q78 340 78 322 L78 172 Q78 140 92 128Z" />
        </clipPath>
      </defs>

      {/* the shadow on the table */}
      <ellipse cx="170" cy="346" rx="116" ry="11" fill="#0008" />

      {/* a faint pink glow inside */}
      <path d="M92 128 L248 128 Q262 140 262 172 L262 322 Q262 340 244 340 L96 340 Q78 340 78 322 L78 172 Q78 140 92 128Z" fill="#ffd9e0" fillOpacity="0.12" />

      {/* the hearts, right up to the shoulders */}
      <g clipPath="url(#jj-inside)">
        {HEARTS.map((h, i) => (
          <g key={i} transform={`translate(${h.x} ${h.y}) rotate(${h.r}) scale(${h.s})`}>
            <path d={HEART} fill={h.color} stroke="#7f1d3a55" strokeWidth="1.2" />
            <path d="M-14 -8 Q-12 -14 -6 -14" stroke="#ffffff88" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>

      {/* the glass */}
      <path
        d="M92 128 L248 128 Q262 140 262 172 L262 322 Q262 340 244 340 L96 340 Q78 340 78 322 L78 172 Q78 140 92 128Z"
        fill="url(#jj-glass)"
        stroke="#fbe3e8bb"
        strokeWidth="2"
      />
      <path d="M90 170 L90 318" stroke="#ffffff88" strokeWidth="5" strokeLinecap="round" />
      <path d="M250 190 L250 300" stroke="#ffffff55" strokeWidth="3" strokeLinecap="round" />
      <rect x="86" y="108" width="168" height="24" rx="6" fill="#ffffff22" stroke="#fbe3e8bb" strokeWidth="2" />

      {/* the cork stopper pops out and rolls off to the side */}
      <g className="jj-lid">
        <path d="M122 72 L218 72 L212 118 L128 118Z" fill="url(#jj-cork)" stroke="#2e1a0b" strokeWidth="2" />
        <rect x="106" y="50" width="128" height="26" rx="12" fill="url(#jj-cork)" stroke="#2e1a0b" strokeWidth="2" />
        <path d="M118 58 Q170 52 222 58" stroke="#ffffff30" strokeWidth="3" fill="none" strokeLinecap="round" />
        {[
          [130, 62], [150, 68], [176, 60], [198, 66], [218, 61], [140, 84], [166, 92], [190, 86], [152, 106], [182, 108], [204, 98], [136, 100],
        ].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={i % 3 === 0 ? 3.2 : 2.2} ry={i % 2 ? 1.6 : 2.2} fill={i % 2 ? "#2e1a0b" : "#9a6c3c"} opacity="0.7" />
        ))}
        <path d="M130 80 Q170 86 210 80 M132 96 Q170 102 208 96" stroke="#2e1a0b" strokeWidth="1.5" fill="none" opacity="0.5" />
      </g>

      {/* a small card on twine: it falls away as the jar opens */}
      <g className="jj-bow">
        <path d="M86 118 Q170 130 254 118" stroke="#c9a77c" strokeWidth="4" fill="none" />
        <circle cx="92" cy="121" r="6" fill="#bfa075" stroke="#a8875c" strokeWidth="1.5" />
        <path d="M92 124 Q96 142 110 160" stroke="#c9a77c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <g transform="translate(96 156) rotate(-7)">
          <rect x="0" y="0" width="100" height="62" rx="5" fill="#fff4f6" stroke="#f4a3b5" strokeWidth="2" />
          <rect x="5" y="5" width="90" height="52" rx="3" fill="none" stroke="#f4a3b5" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="14" cy="10" r="3" fill="#14050b" stroke="#c9a77c" strokeWidth="1.5" />
          <text x="50" y="30" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="12" fill="#b4536a">from</text>
          <text x="50" y="49" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="18" fill="#9f1239">Jungwon</text>
        </g>
      </g>
    </svg>
  );
}
