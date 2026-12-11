"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { Finale, Smoke } from "./finale";
import Music from "./music";
import "./party.css";

// lounge → flicker → castle (on its own for a while) → invite
// then, once accepted: smoke → door → party
type Phase = "lounge" | "flicker" | "castle" | "invite" | "smoke" | "door" | "party";

const TIMELINE: [Phase, number][] = [
  ["flicker", 1500],
  ["castle", 6500],
  ["invite", 12500],
];

// Over the chat there is no lounge to wait in: the flicker starts at once.
const TIMELINE_OVER_CHAT: [Phase, number][] = [
  ["castle", 5000],
  ["invite", 11000],
];

const BATS = [
  { top: "14%", size: 58, time: 13, delay: 0 },
  { top: "28%", size: 36, time: 17, delay: -6 },
  { top: "8%", size: 26, time: 20, delay: -11 },
  { top: "42%", size: 46, time: 15, delay: -3 },
  { top: "20%", size: 22, time: 23, delay: -17 },
  { top: "34%", size: 18, time: 19, delay: -9 },
  { top: "5%", size: 34, time: 16, delay: -13 },
];

// Counted from the moment the invitation is accepted.
const AFTER_ACCEPT: [Phase, number][] = [
  ["door", 3000],
  ["party", 10000],
];

// Spread by index rather than at random, so server and browser render the same.
const spread = (i: number, step: number, range: number) => (i * step) % range;

export default function Party({ overChat }: { overChat?: boolean }) {
  const [run, setRun] = useState(0);

  return (
    <main className={`party ${overChat ? "is-chat" : ""}`}>
      <Scene key={run} overChat={overChat} />
      {overChat ? (
        // The chat is in the page around this one, which closes it.
        <button type="button" className="party-replay" onClick={() => window.parent.postMessage({ type: "party-close" }, window.location.origin)}>
          ✕ Back to chat
        </button>
      ) : (
        <button type="button" className="party-replay" onClick={() => setRun(run + 1)}>
          Replay
        </button>
      )}
    </main>
  );
}

function Scene({ overChat }: { overChat?: boolean }) {
  const [phase, setPhase] = useState<Phase>(overChat ? "flicker" : "lounge");
  const [open, setOpen] = useState(false);
  // The envelope can only be opened once it has finished flying in.
  const [landed, setLanded] = useState(false);

  const accepted = phase === "smoke" || phase === "door" || phase === "party";

  useEffect(() => {
    if (!accepted) return;
    const timers = AFTER_ACCEPT.map(([next, at]) => setTimeout(() => setPhase(next), at));
    return () => timers.forEach(clearTimeout);
  }, [accepted]);

  useEffect(() => {
    const timers = (overChat ? TIMELINE_OVER_CHAT : TIMELINE).map(([next, at]) => setTimeout(() => setPhase(next), at));
    return () => timers.forEach(clearTimeout);
  }, [overChat]);

  return (
    <div className={`party-scene is-${phase}`}>
      {!overChat && <Image src="/assets/backgrounds/login.png" alt="" fill preload className="party-lounge" />}
      <Castle />
      <div aria-hidden className="party-dark" />
      {/* The song comes in with the first flicker and plays to the end. */}
      <Music on={phase !== "lounge"} />

      {(phase === "invite" || phase === "smoke") && (
        <div className="party-invite">
          <button
            type="button"
            className={`envelope-3d ${open ? "is-open" : ""}`}
            onClick={() => setOpen(true)}
            disabled={!landed}
            onAnimationEnd={(event) => event.animationName === "party-fly-in" && setLanded(true)}
            aria-label={open ? undefined : "Open the envelope"}
            aria-expanded={open}
          >
            <span className="env-back" />
            <span className="env-letter" aria-hidden={!open}>
              <span className="env-small">You are invited to the</span>
              <span className="env-big">Bloody Birthday Party</span>
              <span className="env-small">of</span>
              <span className="env-name">Mercy</span>
              <span className="env-warning">You cannot refuse.</span>
            </span>
            <Pocket />
            <Flap />
            <WaxSeal />
          </button>
          {landed && !open && <p className="party-hint">Tap to open</p>}
          {/* The only choice there is. */}
          {open && (
            <button type="button" className="party-accept" onClick={() => setPhase("smoke")}>
              I&apos;ll be there
            </button>
          )}
        </div>
      )}

      {(phase === "castle" || phase === "invite") && <Smoke />}
      {phase === "smoke" && <Smoke thick />}
      {(phase === "door" || phase === "party") && <Finale inside={phase === "party"} />}
    </div>
  );
}

// The side and bottom folds of the envelope, each shaded a little differently.
function Pocket() {
  return (
    <svg className="env-front" viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="env-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fbf7ee" />
          <stop offset="1" stopColor="#e9e1d1" />
        </linearGradient>
        <linearGradient id="env-bottom" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf8" />
          <stop offset="1" stopColor="#ece4d4" />
        </linearGradient>
      </defs>
      <path d="M0 0 L50 35 L0 64Z" fill="url(#env-side)" />
      <path d="M100 0 L50 35 L100 64Z" fill="url(#env-side)" />
      {/* A soft shadow under the bottom fold, then the fold itself. */}
      <path d="M0 64 L45 30.5 Q50 27 55 30.5 L100 64Z" fill="#5b432622" />
      <path d="M0 64 L45 31.8 Q50 28.5 55 31.8 L100 64Z" fill="url(#env-bottom)" stroke="#cfc3ac" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <path d="M0 0 L50 35 L100 0" fill="none" stroke="#cfc3ac" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <path d="M0 0 V64 H100 V0" fill="none" stroke="#bfb199" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Flap() {
  return (
    <span className="env-flap" aria-hidden>
      <svg viewBox="0 0 100 37" preserveAspectRatio="none">
        <defs>
          <linearGradient id="env-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4eee1" />
            <stop offset="1" stopColor="#fffdf8" />
          </linearGradient>
        </defs>
        <path d="M0 0 H100 L55 34 Q50 37.5 45 34Z" fill="url(#env-top)" stroke="#c9bca3" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d="M5 1.6 L46 32 Q50 34.6 54 32 L95 1.6" fill="none" stroke="#a8926d55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

// A blob of red wax: an uneven rim, a pressed-in centre, a bat and Mercy's initial.
function WaxSeal() {
  const rim = "M52 4C63 3 67 11 76 14C87 17 95 24 93 35C92 43 98 50 95 61C92 71 83 71 79 80C74 90 63 97 52 94C43 92 36 97 26 91C17 86 17 77 11 70C3 62 4 53 7 45C10 37 5 27 14 20C22 14 28 15 35 9C40 5 45 4 52 4Z";
  return (
    <span className="env-seal" aria-hidden>
      <svg viewBox="0 0 100 100">
        <defs>
          <radialGradient id="wax" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#d3232f" />
            <stop offset="0.55" stopColor="#9b0f1c" />
            <stop offset="1" stopColor="#560610" />
          </radialGradient>
          <linearGradient id="wax-dip" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5c0611" />
            <stop offset="1" stopColor="#c01c29" />
          </linearGradient>
        </defs>
        <path d={rim} fill="url(#wax)" />
        <ellipse cx="30" cy="20" rx="13" ry="5" transform="rotate(-32 30 20)" fill="#ffffff55" />
        <circle cx="50" cy="50" r="32" fill="url(#wax-dip)" />
        <circle cx="50" cy="50" r="32" fill="none" stroke="#e8505b" strokeOpacity="0.5" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="27" fill="none" stroke="#3f030a" strokeWidth="1.5" strokeDasharray="0.1 4.6" strokeLinecap="round" />
        {/* Drawn twice, offset, so the design looks raised. */}
        {[
          { dy: 1.4, fill: "#3f030a" },
          { dy: 0, fill: "#f08a8f" },
        ].map(({ dy, fill }) => (
          <g key={fill} fill={fill} transform={`translate(0 ${dy})`}>
            <path transform="translate(35 27) scale(0.3)" d="M50 14 L54 8 L56 16 Q75 0 100 6 Q86 12 86 26 Q76 18 70 28 Q62 22 56 30 L50 36 L44 30 Q38 22 30 28 Q24 18 14 26 Q14 12 0 6 Q25 0 44 16 L46 8Z" />
            <text x="50" y="68" textAnchor="middle" fontFamily="Georgia, serif" fontSize="31" fontWeight="700" fontStyle="italic">M</text>
          </g>
        ))}
      </svg>
    </span>
  );
}

// Back to front, as [x, wall top, width, base, roof height].
const FAR_TOWERS = [
  [292, 235, 44, 440, 105],
  [366, 175, 38, 440, 120],
  [592, 150, 42, 440, 125],
  [668, 245, 46, 440, 100],
];
const KEEP_TOWERS = [
  [418, 215, 34, 330, 90],
  [462, 150, 76, 330, 130],
  [550, 225, 32, 330, 85],
];
const FRONT_TOWERS = [
  [205, 315, 66, 500, 115],
  [330, 340, 48, 500, 90],
  [622, 340, 48, 500, 90],
  [730, 300, 70, 500, 125],
];

// Window positions with their size.
const WINDOWS = [
  [308, 262, 1], [379, 205, 0.9], [606, 182, 1], [684, 275, 1],
  [429, 240, 0.7], [483, 185, 1.1], [505, 185, 1.1], [494, 238, 1], [560, 250, 0.7],
  [232, 345, 1.2], [232, 410, 1], [348, 368, 0.9], [640, 368, 0.9], [759, 335, 1.2], [759, 405, 1],
  [408, 365, 1.2], [440, 365, 1.2], [550, 365, 1.2], [582, 365, 1.2],
];

function Tower({ at: [x, y, w, base, roof] }: { at: number[] }) {
  const mid = x + w / 2;
  const spire = `M${x - 9} ${y} Q${mid - w * 0.06} ${y - roof * 0.2} ${mid} ${y - roof} Q${mid + w * 0.06} ${y - roof * 0.2} ${x + w + 9} ${y}Z`;
  return (
    <g>
      <rect x={x} y={y} width={w} height={base - y} fill="url(#round)" />
      <rect x={x} y={y} width={w} height={base - y} fill="url(#stone)" />
      {/* The ledge under the roof and the stones holding it up. */}
      <rect x={x - 5} y={y} width={w + 10} height="7" fill="#220d1c" />
      {Array.from({ length: Math.floor(w / 11) }, (_, i) => (
        <path key={i} d={`M${x + i * 11 + 2} ${y + 7} h6 l-3 7Z`} fill="#241230" />
      ))}
      <path d={spire} fill="url(#roof)" />
      <path d={spire} fill="url(#tiles)" />
      <path d={`M${mid} ${y - roof} Q${mid + w * 0.06} ${y - roof * 0.2} ${x + w + 9} ${y}`} fill="none" stroke="#d11a35" strokeOpacity="0.55" strokeWidth="1.2" />
      <path d={`M${mid} ${y - roof} v-17 M${mid - 4} ${y - roof - 11} h8`} stroke="#060208" strokeWidth="2" />
      {/* Moonlight on the right-hand edge. */}
      <rect x={x + w - 1.5} y={y + 7} width="1.5" height={base - y - 7} fill="#d11a3577" />
    </g>
  );
}

function Wall({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  return (
    <g>
      {Array.from({ length: Math.floor(width / 22) }, (_, i) => (
        <rect key={i} x={x + i * 22 + 4} y={y - 11} width="13" height="12" fill="#12081a" />
      ))}
      <rect x={x} y={y} width={width} height={height} fill="url(#wall)" />
      <rect x={x} y={y} width={width} height={height} fill="url(#stone)" />
      <rect x={x} y={y} width={width} height="4" fill="#2a1020" />
    </g>
  );
}

function Castle() {
  return (
    <div className="party-castle" aria-hidden>
      <div className="stars" />
      <div className="moon" />
      <div className="cloud" />
      {/* "slice" crops the sides on a narrow screen, keeping the keep in the middle. */}
      <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#150a1c" />
            <stop offset="1" stopColor="#050208" />
          </linearGradient>
          {/* Dark to lit across, which makes a tower look round. */}
          <linearGradient id="round" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#050208" />
            <stop offset="0.7" stopColor="#1b0c20" />
            <stop offset="1" stopColor="#34101f" />
          </linearGradient>
          <linearGradient id="roof" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#030104" />
            <stop offset="1" stopColor="#240510" />
          </linearGradient>
          <pattern id="stone" width="24" height="16" patternUnits="userSpaceOnUse">
            <path d="M0 0.5 H24 M0 8.5 H24 M6 0 V8 M18 8 V16" stroke="#00000066" strokeWidth="1" fill="none" />
            <path d="M7 2 H17 M19 10 H24" stroke="#ffffff0f" strokeWidth="1" />
          </pattern>
          <pattern id="tiles" width="10" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 2 Q5 9 10 2" stroke="#00000088" fill="none" />
          </pattern>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#ff1f1f" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ff1f1f" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Mountains, paler the further away they are. */}
        <path d="M0 430 L90 330 L150 385 L250 280 L330 390 L450 300 L560 400 L700 290 L790 370 L890 300 L1000 390 V600 H0Z" fill="#33040f" opacity="0.7" />
        <path d="M0 480 L110 400 L200 455 L300 385 L420 470 L640 400 L760 455 L880 390 L1000 450 V600 H0Z" fill="#14020a" />

        {FAR_TOWERS.map((tower) => <Tower key={tower[0]} at={tower} />)}
        <Wall x={300} y={320} width={400} height={170} />
        {KEEP_TOWERS.map((tower) => <Tower key={tower[0]} at={tower} />)}
        <Wall x={396} y={330} width={208} height={170} />
        <Wall x={255} y={405} width={490} height={95} />
        {FRONT_TOWERS.map((tower) => <Tower key={tower[0]} at={tower} />)}

        {WINDOWS.map(([x, y, size], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${size})`}>
            <circle cx="6" cy="14" r="22" fill="url(#glow)" />
            <path d="M-2 28 V9 Q0 -1 6 -5 Q12 -1 14 9 V28Z" fill="#150818" />
            <path className="window" style={{ animationDelay: `${-spread(i, 7, 10) / 3}s` }} d="M0 26 V10 Q1 3 6 0 Q11 3 12 10 V26Z" />
            <path d="M6 1 V26 M0 14 H12" stroke="#2a0f14" strokeWidth="1.2" />
            <rect x="-3" y="27" width="18" height="3" fill="#241020" />
          </g>
        ))}

        {/* The gate: a stone arch, a red glow and the iron grille. */}
        <path d="M455 500 V450 Q462 415 500 400 Q538 415 545 450 V500Z" fill="#220d18" />
        <path d="M466 500 V454 Q472 427 500 414 Q528 427 534 454 V500Z" fill="#6d0f1c" />
        <path d="M477 428 V500 M489 419 V500 M500 414 V500 M511 419 V500 M523 428 V500 M466 450 H534 M466 470 H534" stroke="#0d040f" strokeWidth="2.5" />

        {/* The cliff it stands on, and the path up to the gate. */}
        <path d="M0 600 V545 L90 520 L170 505 L215 488 L300 496 L455 496 H545 L700 496 L790 486 L850 515 L930 525 L1000 505 V600Z" fill="#060208" />
        <path d="M170 505 L215 488 L235 540 L205 600 H150 L190 545Z M850 515 L790 486 L765 535 L805 600 H870 L825 548Z M300 496 L330 545 L310 600 L360 545Z" fill="#140610" />
        <path d="M478 500 H522 Q540 535 500 555 Q470 572 560 600 H420 Q420 575 472 550 Q505 530 478 500Z" fill="#1f0710" />

        {/* Bare trees in the foreground. */}
        {["translate(70 600)", "translate(935 600) scale(-1.15 1.15)"].map((place) => (
          <path
            key={place}
            transform={place}
            d="M0 0 Q8 -60 -2 -110 Q-6 -140 6 -175 M-1 -95 Q-25 -115 -52 -118 M-30 -115 Q-38 -132 -34 -148 M0 -120 Q28 -138 40 -165 M26 -141 Q46 -142 60 -136 M2 -158 Q-18 -170 -24 -196"
            fill="none"
            stroke="#07020a"
            strokeWidth="7"
            strokeLinecap="round"
          />
        ))}
      </svg>
      {BATS.map((bat, i) => (
        <svg
          key={i}
          className="bat"
          viewBox="0 0 100 40"
          style={{ top: bat.top, width: bat.size, animationDuration: `${bat.time}s`, animationDelay: `${bat.delay}s` } as CSSProperties}
        >
          <path d="M50 14 L54 8 L56 16 Q75 0 100 6 Q86 12 86 26 Q76 18 70 28 Q62 22 56 30 L50 36 L44 30 Q38 22 30 28 Q24 18 14 26 Q14 12 0 6 Q25 0 44 16 L46 8Z" />
        </svg>
      ))}
      <div className="fog" />
    </div>
  );
}
