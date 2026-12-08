import Image from "next/image";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Cake from "./cake";
import GiftTable from "./gifts";
import BatMessenger, { Blackout } from "./messenger";
import "./wish.css";

const COLORS = ["#fcd34d", "#f9a8d4", "#a78bfa", "#67e8f9", "#ffffff"];

// Pops up a little while after you walk in, and can be brought back.
export default function Wish() {
  const [state, setState] = useState<"waiting" | "open" | "cake" | "fight" | "jay" | "bat" | "gifts" | "closed">("waiting");

  useEffect(() => {
    // 2.5s of walking through the door, then about 7.5s to look around.
    const timer = setTimeout(() => setState("open"), 10000);
    return () => clearTimeout(timer);
  }, []);

  // Kept the same between renders, so the cake's timer isn't restarted.
  const afterCake = useCallback(() => setState("fight"), []);
  const toGifts = useCallback(() => setState("gifts"), []);

  if (state === "waiting") return null;
  if (state === "cake") return <Cake onDone={afterCake} />;
  if (state === "fight") {
    return (
      <Popup key="fight" photo="cake%20fight.jpeg" alt="The members laughing, with cake on their faces" width={736} height={736}>
        <figcaption>
          <strong id="wish-title">Cake fightttttt!!</strong>
          <span>That was awesome. Did you like your cake?</span>
        </figcaption>
        <button type="button" autoFocus onClick={() => setState("jay")}>
          Yes!
        </button>
      </Popup>
    );
  }
  if (state === "jay") {
    return (
      <Popup key="jay" roll photo="jay%20cake.jpeg" alt="Jay smiling, with cake on his face" width={736} height={920}>
        <figcaption>
          <strong id="wish-title">Phew!</strong>
          <span>Jay spent hours making it. 🎂</span>
        </figcaption>
        <button type="button" autoFocus onClick={() => setState("bat")}>
          Continue
        </button>
      </Popup>
    );
  }
  if (state === "bat") return <BatMessenger onGo={toGifts} />;
  if (state === "gifts") {
    return (
      <>
        <GiftTable onClose={() => setState("closed")} />
        <Blackout />
      </>
    );
  }
  if (state === "closed") {
    // Back in the party room, with the way to the gift room and the wish both on hand.
    return (
      <>
        <button type="button" className="wish-again" onClick={() => setState("open")}>
          See the wish again
        </button>
        <button type="button" className="wish-gifts" onClick={() => setState("gifts")}>
          🎁 Go to the gift room
        </button>
      </>
    );
  }

  return (
    <Popup photo="partywelcome.jpeg" alt="The members holding a birthday cake" width={736} height={491}>
      <figcaption>
        <strong id="wish-title">Happy birthday!</strong>
        <span>
          We threw this party just for you. Thank you for being born, and for staying by our side. Tonight is all yours,
          so make a wish. 🖤
        </span>
        <small>With love, ENHYPEN</small>
      </figcaption>
      <button type="button" autoFocus onClick={() => setState("cake")}>
        Blow out the candles
      </button>
    </Popup>
  );
}

// A polaroid over the party, with confetti. It drops in, or rolls in from the side.
function Popup({
  photo,
  alt,
  width,
  height,
  roll,
  children,
}: {
  photo: string;
  alt: string;
  width: number;
  height: number;
  roll?: boolean;
  children: ReactNode;
}) {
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
      <figure className={`polaroid ${roll ? "is-rolling" : ""} ${height >= width ? "is-tall" : ""}`}>
        <Image src={`/assets/party/${photo}`} alt={alt} width={width} height={height} preload />
        {children}
      </figure>
    </div>
  );
}
