import Image from "next/image";
import { useEffect, useState } from "react";
import Cake from "./cake";
import "./wish.css";

const COLORS = ["#fcd34d", "#f9a8d4", "#a78bfa", "#67e8f9", "#ffffff"];

// Pops up a little while after you walk in, and can be brought back.
export default function Wish() {
  const [state, setState] = useState<"waiting" | "open" | "cake" | "closed">("waiting");

  useEffect(() => {
    // 2.5s of walking through the door, then about 4s to look around.
    const timer = setTimeout(() => setState("open"), 6500);
    return () => clearTimeout(timer);
  }, []);

  if (state === "waiting") return null;
  if (state === "cake") return <Cake onDone={() => setState("closed")} />;
  if (state === "closed") {
    return (
      <button type="button" className="wish-again" onClick={() => setState("open")}>
        See the wish again
      </button>
    );
  }

  return (
    <div className="wish" role="dialog" aria-modal="true" aria-labelledby="wish-title">
      {/* Spread by index rather than at random, so every render matches. */}
      {Array.from({ length: 60 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="wish-confetti"
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${((i * 7) % 20) / 20}s`,
            animationDuration: `${2.5 + ((i * 11) % 15) / 10}s`,
          }}
        />
      ))}
      <figure className="polaroid">
        <Image src="/assets/party/partywelcome.jpeg" alt="The members holding a birthday cake" width={736} height={491} preload />
        <figcaption>
          <strong id="wish-title">Happy birthday!</strong>
          <span>
            We threw this party just for you. Thank you for being born, and for staying by our side. Tonight is all
            yours, so make a wish. 🖤
          </span>
          <small>With love, ENHYPEN</small>
        </figcaption>
        <button type="button" autoFocus onClick={() => setState("cake")}>
          Blow out the candles
        </button>
      </figure>
    </div>
  );
}
