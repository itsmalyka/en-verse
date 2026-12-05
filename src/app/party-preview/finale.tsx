import Room from "./room";
import Wish from "./wish";
import "./finale.css";

// Black smoke that rolls across the screen.
export function Smoke({ thick }: { thick?: boolean }) {
  return (
    <div className={`smoke ${thick ? "is-thick" : ""}`} aria-hidden>
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} style={{ left: `${(i * 37) % 100 - 20}%`, animationDelay: `${((i * 7) % 14) / 10}s` }} />
      ))}
    </div>
  );
}

// The castle doors swing open onto the party, then we walk through them.
export function Finale({ inside }: { inside: boolean }) {
  return (
    <div className="finale">
      <Room />
      <div className={`doorway ${inside ? "is-through" : ""}`} aria-hidden>
        <div className="arch">
          {["left", "right"].map((side) => (
            <div key={side} className={`door door-${side}`}>
              <span className="strap" />
              <span className="strap" />
              <span className="strap" />
              <span className="knocker" />
            </div>
          ))}
        </div>
      </div>
      <Smoke />
      {inside && <Wish />}
    </div>
  );
}
