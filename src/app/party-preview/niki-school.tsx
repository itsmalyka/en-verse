import { Press_Start_2P, VT323 } from "next/font/google";
import Image from "next/image";
import { useEffect, useState } from "react";
import Avatar, { HAIR, type Hair, type Headset, type Outfit, type Bag } from "./niki-avatar";
import { GiftSong, useSong } from "./gift-song";
import "./niki-school.css";

type Step = "ask" | "welcome" | "hair" | "salon" | "reveal" | "edge" | "tryon" | "changing" | "twins" | "headset" | "wearing" | "bag" | "done";

const CHOICES: Hair[] = ["blonde", "oreo", "pink", "red"];

// Where the foam sits, as percentages of her picture: over the crown and down both sides.
const FOAM = [[36, 5], [50, 3], [64, 5], [28, 11], [44, 10], [58, 10], [72, 11], [25, 20], [75, 20], [27, 31], [73, 31], [50, 7]];

// The three headsets, and what Ni-ki says about each.
const HEADSETS: { id: Headset; name: string; line: string }[] = [
  { id: "black", name: "Classic black", line: "clean choice. you look so cool it's kind of unfair" },
  { id: "cat", name: "Cat ears", line: "okay that's adorable. cute and cool, i didn't know you could do both" },
  { id: "angel", name: "Angel wings", line: "wings suit you. like you were made to wear them" },
];

const BAGS: { id: Bag; name: string }[] = [
  { id: "sling", name: "Red sling bag" },
  { id: "backpack", name: "Grey backpack" },
  { id: "purse", name: "Purse" },
];

const PHOTO = "/assets/niki_gift/1.png";

/** The board Ni-ki made for her. */
const PINTEREST = "https://pin.it/1YCYUAMrO";

// A blocky arcade face for headings and buttons, and an easier one to read for the rest.
const blocks = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--nk-blocks" });
const text = VT323({ weight: "400", subsets: ["latin"], variable: "--nk-text" });
const FONTS = `${blocks.variable} ${text.variable}`;

// What a game character says, typed out a letter at a time.
function Typed({ line }: { line: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const step = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? line.length : 1;
    const timer = setInterval(() => setCount((n) => Math.min(line.length, n + step)), 40);
    return () => clearInterval(timer);
  }, [line]);

  return (
    <>
      <span className="sr-only">{line}</span>
      {/* The rest of the line is there but unseen, so the box doesn't grow as it types. */}
      <span aria-hidden>
        {line.slice(0, count)}
        <span className="nk-untyped">{line.slice(count)}</span>
      </span>
    </>
  );
}

// Ni-ki's picture, in his square-step bubble.
function Bubble() {
  return (
    <div className="nk-bubble">
      <div>
        <Image src={PHOTO} alt="Ni-ki" fill sizes="200px" unoptimized />
      </div>
    </div>
  );
}

// Something Ni-ki says, in the game's message box.
function Says({ line }: { line: string }) {
  return (
    <div className="nk-dialogue">
      <b className="nk-name">NI-KI</b>
      <p>
        <Typed line={line} />
      </p>
      <i aria-hidden>▼</i>
    </div>
  );
}

// Ni-ki's gift, with its song playing from the moment it opens.
export default function NikiGift({ onClose }: { onClose: () => void }) {
  const song = useSong("/assets/audios/checkmate.mp3");
  return (
    <>
      <GiftSong song={song} className="nk-sound" />
      <School onClose={onClose} />
    </>
  );
}

// A makeover. She stands to one side while the lessons roll on beside her.
function School({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>("ask");
  const [hair, setHair] = useState<Hair>("brown");
  const [picked, setPicked] = useState<Hair>("brown");
  const [outfit, setOutfit] = useState<Outfit>("classic");
  /** Whether she has opened the board yet, which brings up the way forward. */
  const [seen, setSeen] = useState(false);
  const [headset, setHeadset] = useState<Headset>();
  const [bag, setBag] = useState<Bag>();

  // The new colour goes on while the foam hides her hair, then comes the reveal.
  useEffect(() => {
    if (step !== "salon") return;
    const dye = setTimeout(() => setHair(picked), 1800);
    const done = setTimeout(() => setStep("reveal"), 3400);
    return () => {
      clearTimeout(dye);
      clearTimeout(done);
    };
  }, [step, picked]);

  // The new outfit goes on behind the curtain.
  useEffect(() => {
    if (step !== "changing") return;
    const dress = setTimeout(() => setOutfit("edgy"), 1200);
    const done = setTimeout(() => setStep("twins"), 2500);
    return () => {
      clearTimeout(dress);
      clearTimeout(done);
    };
  }, [step]);

  function choose(colour: Hair) {
    setPicked(colour);
    setStep("salon");
  }

  // He asks first, then introduces the school. She isn't on screen until class starts.
  if (step === "ask" || step === "welcome") {
    return (
      <div className={`nk is-opening ${FONTS}`}>
        <button type="button" className="nk-exit" onClick={onClose}>
          Back to the table
        </button>
        {step === "ask" ? (
          <div className="nk-panel" key="ask">
            <Bubble />
            <Says line="heard you wanted to be as cool as me?" />
            <button type="button" className="nk-btn" autoFocus onClick={() => setStep("welcome")}>
              ▶ Yes
            </button>
          </div>
        ) : (
          <div className="nk-panel" key="welcome">
            <p className="nk-kicker">Introducing</p>
            <h2 className="nk-title">
              <span>Ni-ki&apos;s</span>
              School for the Cool
            </h2>
            <Says line="don't worry, i got you" />
            <button type="button" className="nk-btn" autoFocus onClick={() => setStep("hair")}>
              ▶ Start class
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`nk ${FONTS}`}>
      <button type="button" className="nk-exit" onClick={onClose}>
        Back to the table
      </button>

      <div className={`nk-model is-${step}`}>
        <div className="nk-figure">
          <Avatar hair={hair} outfit={outfit} headset={headset} bag={bag} />
          {step === "changing" && <div className="nk-curtain" aria-hidden />}
          {step === "salon" && (
            <div className="nk-salon" aria-hidden>
              {FOAM.map(([left, top], i) => (
                <i key={i} style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${(i % 5) * 0.12}s` }} />
              ))}
              <b className="nk-tool is-scissors">✂️</b>
              <b className="nk-tool is-brush">🖌️</b>
              <b className="nk-tool is-dryer">💨</b>
            </div>
          )}
          {["reveal", "twins", "wearing", "done"].includes(step) && (
            <div className="nk-sparkles" aria-hidden>
              {Array.from({ length: 6 }, (_, i) => (
                <b key={i} style={{ left: i % 2 ? "86%" : "6%", top: `${6 + i * 12}%`, animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="nk-panel" key={step} aria-live="polite">
        {step === "hair" && (
          <>
            <p className="nk-kicker">Level 01</p>
            <h3>The Hair Studio</h3>
            <p>Your hair&apos;s nice. But it&apos;s time to experiment. Pick one.</p>
            <div className="nk-cards">
              {CHOICES.map((colour) => (
                <button type="button" key={colour} onClick={() => choose(colour)} aria-pressed={hair === colour}>
                  <Avatar hair={colour} outfit={outfit} bust />
                  <span>{HAIR[colour].name}</span>
                </button>
              ))}
            </div>
            {hair !== "brown" && (
              <button type="button" className="nk-btn is-ghost" onClick={() => choose("brown")}>
                ↺ Back to my own hair
              </button>
            )}
          </>
        )}

        {step === "salon" && (
          <>
            <p className="nk-kicker">In the chair</p>
            <h3>Hold still…</h3>
            <p>Stylist Ni-ki is working on your {HAIR[picked].name.toLowerCase()}.</p>
          </>
        )}

        {step === "reveal" && (
          <>
            <p className="nk-kicker">Tada!</p>
            <h3>{HAIR[hair].name} suits you</h3>
            <button type="button" className="nk-btn" autoFocus onClick={() => setStep(outfit === "edgy" ? "twins" : "edge")}>
              Love it, next level
            </button>
            <button type="button" className="nk-btn is-ghost" onClick={() => setStep("hair")}>
              Try another colour
            </button>
          </>
        )}

        {step === "edge" && (
          <>
            <p className="nk-kicker">Level 02 · The outfit</p>
            <Bubble />
            <Says line="wait, your style is so cute and fresh, but it needs to borrow some edge from mine" />
            <a
              className={seen ? "nk-btn is-ghost" : "nk-btn"}
              href={PINTEREST}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setSeen(true)}
            >
              ▶ See my board
            </a>
            {seen && (
              <button type="button" className="nk-btn" onClick={() => setStep("tryon")}>
                Next ▶
              </button>
            )}
          </>
        )}

        {step === "tryon" && (
          <>
            <Bubble />
            <Says line="let's try an outfit right now!" />
            <button type="button" className="nk-btn" autoFocus onClick={() => setStep("changing")}>
              ▶ Let&apos;s go
            </button>
          </>
        )}

        {step === "changing" && (
          <>
            <p className="nk-kicker">In the fitting room</p>
            <h3>No peeking…</h3>
          </>
        )}

        {step === "twins" && (
          <>
            <Bubble />
            <Says line="woah, we're twins!" />
            <button type="button" className="nk-btn" autoFocus onClick={() => setStep(headset ? "done" : "headset")}>
              Next ▶
            </button>
            <a className="nk-btn is-ghost" href={PINTEREST} target="_blank" rel="noopener noreferrer">
              See the board again
            </a>
          </>
        )}

        {step === "headset" && (
          <>
            <p className="nk-kicker">Level 03 · Headset</p>
            <Says line="we need to grab a headset to complete the outfit" />
            <div className="nk-cards">
              {HEADSETS.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  aria-pressed={headset === option.id}
                  onClick={() => {
                    setHeadset(option.id);
                    setStep("wearing");
                  }}
                >
                  <Avatar hair={hair} outfit={outfit} headset={option.id} bust />
                  <span>{option.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === "wearing" && (
          <>
            <Bubble />
            <Says line={HEADSETS.find((option) => option.id === headset)?.line ?? ""} />
            <button type="button" className="nk-btn" autoFocus onClick={() => setStep(bag ? "done" : "bag")}>
              Next ▶
            </button>
            <button type="button" className="nk-btn is-ghost" onClick={() => setStep("headset")}>
              Swap headset
            </button>
          </>
        )}

        {step === "bag" && (
          <>
            <p className="nk-kicker">Level 04 · The bag</p>
            <Bubble />
            <Says line="and a bag to accessorise" />
            <div className="nk-cards">
              {BAGS.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  aria-pressed={bag === option.id}
                  onClick={() => {
                    setBag(option.id);
                    setStep("done");
                  }}
                >
                  <Avatar hair={hair} outfit={outfit} headset={headset} bag={option.id} half />
                  <span>{option.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === "done" && (
          <>
            <p className="nk-kicker">Class complete</p>
            <Bubble />
            <Says line="and you're good to go!" />
            <button type="button" className="nk-btn" autoFocus onClick={() => setStep("headset")}>
              Swap headset
            </button>
            <button type="button" className="nk-btn is-ghost" onClick={() => setStep("bag")}>
              Swap bag
            </button>
            <button type="button" className="nk-btn is-ghost" onClick={() => setStep("hair")}>
              Change hair
            </button>
          </>
        )}
      </div>
    </div>
  );
}
