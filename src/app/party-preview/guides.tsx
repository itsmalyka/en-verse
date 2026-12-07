import Image from "next/image";
import { useState } from "react";
import GiftTable from "./gifts";
import "./guides.css";

type Guide = {
  name: string;
  message: string;
  action: string;
  /** Opens its own place, instead of saying "coming soon". */
  opens?: "gifts";
  color: string;
  /** A file in public/assets/party. Until there is one, the bubble shows the initial. */
  photo?: string;
};

const GUIDES: Guide[] = [
  { name: "Sunoo", message: "Come on, let's take some photo booth pictures! 📸", action: "Photo booth", color: "#ec4899" },
  { name: "Jake", message: "To the dance floor! You get to pick the music. 🎶", action: "Dance floor", color: "#38bdf8" },
  { name: "Jay", message: "Feeling thirsty? Let's go have a drink. 🥤", action: "Drinks", color: "#f59e0b" },
  { name: "Jungwon", message: "Your friends left you some messages. Wanna see? 💌", action: "Messages", color: "#a78bfa" },
  { name: "Sunghoon", message: "Psst… there are gifts waiting for you on the table. 🎁", action: "Gift table", color: "#34d399", opens: "gifts" },
];

// Floating bubbles, one for each thing there is to do at the party.
export default function Guides() {
  const [picked, setPicked] = useState<Guide | null>(null);
  // None of the places are built yet.
  const [soon, setSoon] = useState(false);
  const [gifts, setGifts] = useState(false);

  function pick(guide: Guide | null) {
    setPicked(guide);
    setSoon(false);
  }

  return (
    <>
    <div className="guides" onKeyDown={(event) => event.key === "Escape" && pick(null)}>
      {picked && (
        <div key={picked.name} className="guide-note" role="status">
          <button type="button" className="guide-close" aria-label="Close message" onClick={() => pick(null)}>
            ×
          </button>
          <strong style={{ color: picked.color }}>{picked.name}</strong>
          <p>{picked.message}</p>
          <button type="button" className="guide-go" onClick={() => (picked.opens === "gifts" ? setGifts(true) : setSoon(true))}>
            {soon ? "Coming soon ✨" : `Take me to ${picked.opens ? "the " : ""}${picked.action.toLowerCase()}`}
          </button>
        </div>
      )}

      <ul>
        {GUIDES.map((guide, i) => (
          <li key={guide.name} style={{ animationDelay: `${i * 0.25}s` }}>
            <button type="button" aria-pressed={picked === guide} onClick={() => pick(picked === guide ? null : guide)}>
              <span className="bubble" style={{ borderColor: guide.color, color: guide.color, animationDelay: `${-i * 0.8}s` }}>
                {guide.photo ? <Image src={`/assets/party/${guide.photo}`} alt="" fill sizes="80px" /> : guide.name[0]}
              </span>
              <span className="bubble-name">{guide.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
    {gifts && <GiftTable onClose={() => setGifts(false)} />}
    </>
  );
}
