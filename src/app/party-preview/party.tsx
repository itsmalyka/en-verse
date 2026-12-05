"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import "./party.css";

// lounge → win → flicker → castle (dark, with the envelope)
type Phase = "lounge" | "win" | "flicker" | "castle";

const TIMELINE: [Phase, number][] = [
  ["win", 1500],
  ["flicker", 4700],
  ["castle", 6700],
];

// Spread by index rather than at random, so server and browser render the same.
const spread = (i: number, step: number, range: number) => (i * step) % range;

const CONFETTI_COLORS = ["#fcd34d", "#f9a8d4", "#a78bfa", "#67e8f9", "#ffffff"];

export default function Party() {
  const [run, setRun] = useState(0);

  return (
    <main className="party">
      <Scene key={run} />
      <button type="button" className="party-replay" onClick={() => setRun(run + 1)}>
        Replay
      </button>
    </main>
  );
}

function Scene() {
  const [phase, setPhase] = useState<Phase>("lounge");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timers = TIMELINE.map(([next, at]) => setTimeout(() => setPhase(next), at));
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className={`party-scene is-${phase}`}>
      <Image src="/assets/backgrounds/login.png" alt="" fill preload className="party-lounge" />
      <Castle />
      <div aria-hidden className="party-dark" />

      {phase === "win" && <Win />}

      {phase === "castle" && (
        <div className="party-invite">
          <button
            type="button"
            className={`envelope-3d ${open ? "is-open" : ""}`}
            onClick={() => setOpen(true)}
            aria-label={open ? undefined : "Open the envelope"}
            aria-expanded={open}
          >
            <span className="env-back" />
            <span className="env-letter" aria-hidden={!open}>
              <span className="env-small">You are invited to the</span>
              <span className="env-big">Bloody Birthday Party</span>
              <span className="env-small">of</span>
              <span className="env-name">Mercy</span>
            </span>
            <span className="env-front" />
            <span className="env-flap" />
            <span className="env-seal">M</span>
          </button>
          {!open && <p className="party-hint">Tap to open</p>}
        </div>
      )}
    </div>
  );
}

function Win() {
  return (
    <div className="party-win" role="status">
      <div className="win-rays" aria-hidden />
      {Array.from({ length: 70 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="confetti"
          style={{
            left: `${spread(i, 37, 100)}%`,
            background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${spread(i, 7, 20) / 20}s`,
            animationDuration: `${2 + spread(i, 11, 15) / 10}s`,
          }}
        />
      ))}
      <p className="win-title">YOU WIN!</p>
    </div>
  );
}

const BATS = [
  { top: "14%", size: 54, time: 11, delay: 0 },
  { top: "26%", size: 34, time: 14, delay: -5 },
  { top: "9%", size: 26, time: 17, delay: -9 },
  { top: "38%", size: 42, time: 12, delay: -3 },
  { top: "20%", size: 22, time: 19, delay: -14 },
];

// Towers as [x, top, width]; each gets a pointed roof.
const TOWERS = [
  [170, 330, 70],
  [270, 250, 80],
  [455, 170, 90],
  [650, 260, 80],
  [760, 340, 70],
];

const WINDOWS = [
  [198, 380], [303, 300], [303, 380], [492, 230], [492, 310],
  [683, 310], [683, 390], [788, 390], [400, 420], [586, 420],
];

function Castle() {
  return (
    <div className="party-castle" aria-hidden>
      <div className="moon" />
      {/* "slice" crops the sides on a phone, keeping the keep in the middle. */}
      <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice">
        <path d="M0 520 Q180 440 330 500 T640 490 T1000 470 V600 H0Z" fill="#1c0a26" />
        <g fill="#0b0310">
          <rect x="230" y="400" width="540" height="170" />
          <rect x="400" y="300" width="200" height="270" />
          {Array.from({ length: 18 }, (_, i) => (
            <rect key={i} x={230 + i * 31} y="386" width="18" height="16" />
          ))}
          {TOWERS.map(([x, y, w]) => (
            <g key={x}>
              <rect x={x} y={y} width={w} height={570 - y} />
              <path d={`M${x - 12} ${y} L${x + w / 2} ${y - w * 1.4} L${x + w + 12} ${y}Z`} />
            </g>
          ))}
          <path d="M0 600 V530 Q200 500 380 560 L620 560 Q800 500 1000 540 V600Z" />
        </g>
        {WINDOWS.map(([x, y], i) => (
          <path
            key={i}
            className="window"
            style={{ animationDelay: `${-spread(i, 7, 10) / 3}s` }}
            d={`M${x} ${y + 30} V${y + 9} Q${x + 8} ${y - 6} ${x + 16} ${y + 9} V${y + 30}Z`}
          />
        ))}
        <path d="M465 570 V505 Q500 455 535 505 V570Z" fill="#7f1d1d" />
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
