import { useEffect, useState, type CSSProperties } from "react";
import { Smoke } from "./finale";
import { GiftBox } from "./gifts";
import "./messenger.css";

const BAT_PATH = "M50 14 L54 8 L56 16 Q75 0 100 6 Q86 12 86 26 Q76 18 70 28 Q62 22 56 30 L50 36 L44 30 Q38 22 30 28 Q24 18 14 26 Q14 12 0 6 Q25 0 44 16 L46 8Z";

// Placed by index rather than at random, so the server and browser agree.
const SWARM = Array.from({ length: 26 }, (_, i) => ({
  top: `${(i * 41) % 90}%`,
  size: 26 + ((i * 17) % 44),
  delay: ((i * 13) % 12) / 10,
  time: 1.1 + ((i * 7) % 8) / 10,
}));

const TO_BLACK = 2600;

// The lights dim, a bat flies in with a gift, and it offers to take you to it.
export default function BatMessenger({ onGo }: { onGo: () => void }) {
  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    // The bat takes about 3s to arrive and settle.
    const timer = setTimeout(() => setAsking(true), 3200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(onGo, TO_BLACK);
    return () => clearTimeout(timer);
  }, [leaving, onGo]);

  return (
    <div className={`messenger ${leaving ? "is-leaving" : ""}`} role="dialog" aria-modal="true" aria-labelledby="messenger-title">
      <div className="carrier" aria-hidden>
        <div className="carrier-sway">
          <svg className="carrier-bat" viewBox="0 0 200 76">
            <g fill="#0a040c" stroke="#2a1020" strokeWidth="1">
              <path className="wing" d="M92 34 C70 8 30 4 4 20 C16 22 22 30 24 42 C32 34 42 36 48 46 C56 38 66 42 74 52 C82 48 90 48 94 44Z" />
              <g transform="translate(200 0) scale(-1 1)">
                <path className="wing" d="M92 34 C70 8 30 4 4 20 C16 22 22 30 24 42 C32 34 42 36 48 46 C56 38 66 42 74 52 C82 48 90 48 94 44Z" />
              </g>
              <ellipse cx="100" cy="40" rx="11" ry="17" />
              <circle cx="100" cy="20" r="9" />
              <path d="M93 15 L90 3 L98 11Z M107 15 L110 3 L102 11Z" />
            </g>
            <circle cx="96" cy="20" r="1.8" fill="#ff2a3a" />
            <circle cx="104" cy="20" r="1.8" fill="#ff2a3a" />
            <path d="M97 27 l1.5 4 l1.5 -4Z M101 27 l1.5 4 l1.5 -4Z" fill="#fff" />
            <path d="M97 56 v10 M103 56 v10" stroke="#0a040c" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="carrier-string" />
          <div className="carrier-gift">
            <GiftBox color="#dc2626" lid={30} />
          </div>
        </div>
      </div>

      {asking && !leaving && (
        <div className="messenger-card">
          <strong id="messenger-title">Something is waiting for you in the next room…</strong>
          <button type="button" autoFocus onClick={() => setLeaving(true)}>
            Take me there
          </button>
        </div>
      )}

      {leaving && (
        <>
          <div className="swarm" aria-hidden>
            {SWARM.map((bat, i) => (
              <svg
                key={i}
                viewBox="0 0 100 40"
                style={{ top: bat.top, width: bat.size, animationDelay: `${bat.delay}s`, animationDuration: `${bat.time}s` } as CSSProperties}
              >
                <path d={BAT_PATH} fill="#000" />
              </svg>
            ))}
          </div>
          <Smoke thick />
          <div className="fade-black" aria-hidden />
        </>
      )}
    </div>
  );
}

// Black that clears away, so the gift table appears out of the dark.
export function Blackout() {
  return <div className="blackout" aria-hidden />;
}
