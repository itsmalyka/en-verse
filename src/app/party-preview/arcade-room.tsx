import { useEffect, useState } from "react";
import "./arcade-room.css";

export type Machine = "hoops" | "beat";

// Ace Zone, Heeseung's favourite arcade. On the first visit the doors slide open onto it.
export default function ArcadeRoom({ arriving, onPick, onClose }: { arriving: boolean; onPick: (machine: Machine) => void; onClose: () => void }) {
  const [doors, setDoors] = useState(arriving);
  const [picked, setPicked] = useState<Machine | null>(null);

  // The doors clear by themselves; a tap on them skips ahead.
  useEffect(() => {
    if (!doors) return;
    const timer = setTimeout(() => setDoors(false), 3200);
    return () => clearTimeout(timer);
  }, [doors]);

  // The camera leans into the chosen machine before its game appears.
  useEffect(() => {
    if (!picked) return;
    const timer = setTimeout(() => onPick(picked), 650);
    return () => clearTimeout(timer);
  }, [picked, onPick]);

  return (
    <div className={`arc ${doors ? "is-arriving" : ""} ${picked ? `is-picked is-${picked}` : ""}`}>
      <div className="arc-room">
        <div className="arc-lights" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ animationDelay: `${-(i % 4) * 0.3}s` }} />
          ))}
        </div>
        <p className="arc-sign">
          ACE ZONE
        </p>
        {/* More machines further back. */}
        <div className="arc-far" aria-hidden>
          {["#8fd3ff", "#ff4d6d", "#7dffb2", "#ffd34d", "#c084fc"].map((color, i) => (
            <i key={color} style={{ color, animationDelay: `${-i * 0.5}s` }} />
          ))}
        </div>
        <div className="arc-floor" aria-hidden />

        <div className="arc-machines">
          <button type="button" className="arc-machine is-hoops" onClick={() => setPicked("hoops")} disabled={doors || !!picked}>
            <HoopsCabinet />
            <span>Bambi Hoops</span>
          </button>
          <button type="button" className="arc-machine is-beat" onClick={() => setPicked("beat")} disabled={doors || !!picked}>
            <BeatCabinet />
            <span>Bambi Beats</span>
          </button>
        </div>
        <p className="arc-hint">Tap a machine to play</p>
      </div>

      {doors && (
        <div className="arc-doors" onClick={() => setDoors(false)} aria-hidden>
          <div className="arc-door is-left">
            <i />
          </div>
          <div className="arc-door is-right">
            <i />
          </div>
          <p>ACE ZONE</p>
        </div>
      )}

      <button type="button" className="arc-exit" onClick={onClose}>
        Back to the table
      </button>
    </div>
  );
}

function HoopsCabinet() {
  return (
    <svg viewBox="0 0 140 250" aria-hidden>
      <ellipse cx="70" cy="244" rx="64" ry="6" fill="#000a" />
      {/* the marquee */}
      <rect x="12" y="4" width="116" height="30" rx="10" fill="#7f1020" stroke="#ff5a6e" strokeWidth="2.5" />
      <text x="70" y="25" textAnchor="middle" fontFamily="Impact, sans-serif" fontSize="16" letterSpacing="1" fill="#fff3c4">BAMBI HOOPS</text>
      {/* the cage, with the backboard and net */}
      <path d="M18 34 V190 M122 34 V190" stroke="#c7c9d6" strokeWidth="5" />
      <rect x="20" y="34" width="100" height="130" fill="#17071f" />
      <path d="M20 40 L60 164 M20 80 L48 164 M20 120 L34 164 M120 40 L80 164 M120 80 L92 164 M120 120 L106 164" stroke="#ffffff22" />
      <rect x="40" y="46" width="60" height="42" fill="#f4f6ff" stroke="#dc2626" strokeWidth="3" />
      <rect x="58" y="66" width="24" height="17" fill="none" stroke="#dc2626" strokeWidth="2" />
      <ellipse cx="70" cy="88" rx="18" ry="4.5" fill="none" stroke="#ff5a1f" strokeWidth="3.5" />
      <path d="M53 90 L62 112 L70 92 L78 112 L87 90 M59 90 L70 112 L81 90" stroke="#ffffffcc" fill="none" />
      {/* the ramp and the balls waiting on it */}
      <path d="M20 164 H120 L134 200 H6Z" fill="#4a0f1c" stroke="#ff5a6e" strokeWidth="1.5" />
      {[42, 70, 98].map((x) => (
        <g key={x}>
          <circle cx={x} cy="183" r="13" fill="#e8701f" stroke="#3a1602" strokeWidth="1.5" />
          <path d={`M${x - 13} 183 H${x + 13} M${x} 170 V196`} stroke="#3a1602" />
        </g>
      ))}
      <rect x="6" y="198" width="128" height="40" rx="4" fill="#26070d" stroke="#ff5a6e" strokeWidth="2" />
      <circle cx="70" cy="218" r="8" fill="#0b0508" stroke="#ffd34d" strokeWidth="2" />
      <path d="M70 214 V222" stroke="#ffd34d" strokeWidth="2" />
    </svg>
  );
}

function BeatCabinet() {
  return (
    <svg viewBox="0 0 140 250" aria-hidden>
      <ellipse cx="70" cy="244" rx="64" ry="6" fill="#000a" />
      <rect x="12" y="4" width="116" height="30" rx="10" fill="#30106b" stroke="#b78cff" strokeWidth="2.5" />
      <text x="70" y="25" textAnchor="middle" fontFamily="Impact, sans-serif" fontSize="16" letterSpacing="1" fill="#fff3c4">BAMBI BEATS</text>
      <path d="M16 34 H124 L130 238 H10Z" fill="#1b0b3a" stroke="#b78cff" strokeWidth="2" />
      {/* the screen, with arrows falling down it */}
      <rect x="26" y="42" width="88" height="104" rx="6" fill="#05020c" stroke="#8fd3ff" strokeWidth="2" />
      <path d="M48 44 V144 M70 44 V144 M92 44 V144" stroke="#ffffff18" />
      <g className="arc-notes">
        <rect x="29" y="52" width="16" height="9" rx="3" fill="#ff4d6d" />
        <rect x="51" y="76" width="16" height="9" rx="3" fill="#ffd34d" />
        <rect x="73" y="62" width="16" height="9" rx="3" fill="#7dffb2" />
        <rect x="95" y="94" width="16" height="9" rx="3" fill="#8fd3ff" />
      </g>
      <path d="M28 130 H112" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" />
      {/* the buttons and the speakers */}
      <path d="M18 156 H122 L132 186 H8Z" fill="#35176e" stroke="#b78cff" strokeWidth="1.5" />
      {["#ff4d6d", "#ffd34d", "#7dffb2", "#8fd3ff"].map((color, i) => (
        <ellipse key={color} cx={34 + i * 24} cy="170" rx="9" ry="6" fill={color} stroke="#0008" strokeWidth="2" />
      ))}
      {[44, 96].map((x) => (
        <g key={x}>
          <circle cx={x} cy="212" r="17" fill="#0b0518" stroke="#8fd3ff" strokeWidth="2" />
          <circle className="arc-cone" cx={x} cy="212" r="7" fill="#35176e" />
        </g>
      ))}
    </svg>
  );
}
