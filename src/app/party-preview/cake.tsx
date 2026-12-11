import { useEffect, useState } from "react";
import "./cake.css";

// Drawn on the reference photo's own 553×495 grid: [base x, base y, flame x, wick y, striped].
const CANDLES = [
  [289, 192, 296, 104, true],
  [217, 211, 216, 128, false],
  [379, 203, 396, 124, true],
  [256, 245, 261, 159, false],
  [411, 239, 428, 151, true],
  [331, 256, 333, 164, false],
] as const;

const CHERRIES = [[150, 174], [483, 226], [172, 264], [390, 284]];

// Chocolate drips as [x, top, bottom].
const DRIPS = [
  [128, 262, 325], [146, 280, 350], [167, 290, 383], [190, 297, 392], [218, 304, 407], [241, 307, 355],
  [263, 309, 416], [289, 311, 360], [301, 311, 398], [345, 311, 382], [384, 308, 358], [424, 303, 378],
  [461, 291, 366], [478, 283, 342], [494, 272, 335],
];

// Points around an oval, for the piped cream.
function ring(cx: number, cy: number, rx: number, ry: number, count: number, from = 0, to = 360) {
  return Array.from({ length: count }, (_, i) => {
    const angle = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180;
    return [Math.round(cx + rx * Math.cos(angle)), Math.round(cy + ry * Math.sin(angle)), i] as const;
  });
}

function Cream({ at: [x, y, i], r }: { at: readonly [number, number, number]; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${i % 2 ? 28 : -22})`}>
      <ellipse rx={r * 1.35} ry={r} fill="#14323f" />
      <path d={`M${-r} 1 Q0 ${-r * 1.4} ${r} -2`} stroke="#3d7182" strokeWidth="2" fill="none" />
    </g>
  );
}

export default function Cake({ onDone }: { onDone: () => void }) {
  // The countdown waits until the wish is ready: 3, 2, 1, then 0 means the candles are blown out.
  const [started, setStarted] = useState(false);
  const [count, setCount] = useState(3);
  const blown = count === 0;

  useEffect(() => {
    if (!started || blown) return;
    const timer = setTimeout(() => setCount(count - 1), 1200);
    return () => clearTimeout(timer);
  }, [started, count, blown]);

  return (
    <div className={`cake-scene ${blown ? "is-blown" : ""}`} role="dialog" aria-modal="true" aria-label="Your birthday cake">
      <div className="cake-glow" aria-hidden />
      <p className="cake-heading">{blown ? "Happy birthday! 🎉" : "Make a wish…"}</p>

      <div className="cake-stage">
        <svg viewBox="0 0 553 495" role="img" aria-label={blown ? "Mercy's birthday cake with its candles blown out" : "Mercy's birthday cake with six burning candles"}>
          <defs>
            <linearGradient id="icing" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8d6a70" />
              <stop offset="0.45" stopColor="#f0cfcb" />
              <stop offset="1" stopColor="#6d4d5c" />
            </linearGradient>
            <radialGradient id="frosting" cx="0.5" cy="0.4" r="0.65">
              <stop offset="0" stopColor="#ff8a3d" />
              <stop offset="0.65" stopColor="#e4521f" />
              <stop offset="1" stopColor="#a8301a" />
            </radialGradient>
            <radialGradient id="cherry" cx="0.35" cy="0.3">
              <stop offset="0" stopColor="#ff8d7a" />
              <stop offset="0.4" stopColor="#e11d1d" />
              <stop offset="1" stopColor="#7a0710" />
            </radialGradient>
            <radialGradient id="halo">
              <stop offset="0" stopColor="#fff3b0" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#ffa621" stopOpacity="0.5" />
              <stop offset="1" stopColor="#ff7a00" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* The white cake board and the shadow on it. */}
          <path d="M0 412 L108 282 L553 268 L553 335 L478 478 Z" fill="#d9c6bd" />
          <path d="M0 412 L478 478 L553 335 V347 L480 493 L0 425Z" fill="#9c857f" />
          <ellipse cx="312" cy="388" rx="218" ry="62" fill="#00000055" />

          {/* Sides. */}
          <path d="M112 232 V345 C130 448 490 462 508 352 V245Z" fill="url(#icing)" />
          {DRIPS.map(([x, top, bottom]) => (
            <path key={x} d={`M${x} ${top - 12} V${bottom}`} stroke="#2a0d14" strokeWidth="11" strokeLinecap="round" />
          ))}
          {ring(310, 348, 202, 80, 34, 4, 176).map((at) => <Cream key={at[2]} at={at} r={13} />)}

          {/* The top, its chocolate edge and piped cream. */}
          <ellipse cx="310" cy="234" rx="198" ry="80" fill="#2a0d14" />
          <ellipse cx="310" cy="230" rx="188" ry="72" fill="url(#frosting)" />
          {ring(310, 232, 188, 74, 50).map((at) => <Cream key={at[2]} at={at} r={at[1] > 232 ? 11 : 8} />)}

          {CHERRIES.map(([x, y]) => (
            <g key={x}>
              <path d={`M${x} ${y - 14} q-2 -12 5 -18`} stroke="#4a1a0c" strokeWidth="2" fill="none" />
              <circle cx={x} cy={y} r="18" fill="url(#cherry)" />
              <ellipse cx={x - 6} cy={y - 7} rx="5" ry="3" fill="#ffffffaa" />
            </g>
          ))}

          {/* The message, in white icing on the clear front half of the top. */}
          <g
            fill="#fffaf0"
            stroke="#7a1f10"
            strokeWidth="3"
            paintOrder="stroke"
            textAnchor="middle"
            fontFamily="'Segoe Script', 'Snell Roundhand', 'Dancing Script', cursive"
            fontWeight="700"
          >
            <text x="291" y="271" fontSize="18">Happy Birthday</text>
            <text x="291" y="290" fontSize="21">Mercy</text>
          </g>

          {CANDLES.map(([bx, by, x, y, striped], i) => (
            <g key={bx}>
              <ellipse cx={bx} cy={by} rx="8" ry="3" fill="#7d2410" />
              <path d={`M${bx} ${by} L${x} ${y}`} stroke={striped ? "#d9a441" : "#5a1c14"} strokeWidth="7" strokeLinecap="round" />
              {striped && <path d={`M${bx} ${by} L${x} ${y}`} stroke="#6b3a16" strokeWidth="7" strokeDasharray="4 7" />}
              <path d={`M${x} ${y} v-5`} stroke="#1c0b06" strokeWidth="2" />
              <g className="flame" style={{ animationDelay: `${i * 0.08}s` }}>
                <circle cx={x} cy={y - 20} r="42" fill="url(#halo)" />
                <path
                  className="flicker"
                  style={{ animationDelay: `${-i * 0.17}s` }}
                  d={`M${x} ${y - 38} C${x + 3} ${y - 28} ${x + 10} ${y - 20} ${x + 8} ${y - 12} C${x + 6} ${y - 2} ${x - 6} ${y - 2} ${x - 8} ${y - 12} C${x - 10} ${y - 20} ${x - 3} ${y - 26} ${x} ${y - 38}Z`}
                  fill="#ffe27a"
                />
                <ellipse cx={x} cy={y - 11} rx="3.5" ry="7" fill="#fffdf0" />
              </g>
              {blown && (
                <path
                  className="wisp"
                  style={{ animationDelay: `${0.35 + i * 0.1}s` }}
                  d={`M${x} ${y - 6} c-12 -18 12 -28 0 -48 s10 -28 2 -44`}
                  stroke="#ddd6e2"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </g>
          ))}
        </svg>
        {/* The breath that puts them out. */}
        {blown && <div className="gust" aria-hidden />}
      </div>

      <div className="cake-foot" aria-live="polite">
        {!started && (
          <>
            <p className="cake-ask">Close your eyes and think of the thing you want most.</p>
            <button type="button" className="cake-btn" autoFocus onClick={() => setStarted(true)}>
              Ready to make your wish?
            </button>
          </>
        )}
        {started && !blown && (
          <span key={count} className="count">
            {count}
          </span>
        )}
        {blown && (
          <button type="button" className="cake-btn is-late" autoFocus onClick={onDone}>
            Back to the party
          </button>
        )}
      </div>
    </div>
  );
}
