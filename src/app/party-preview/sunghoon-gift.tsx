import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import "./sunghoon-gift.css";

// One beat of the story per picture, in the order of the files 1 to 6.
const BEATS = [
  { photo: "1", alt: "Sunghoon with a puzzled, pursed look", lines: ["Sunghoon could not figure out what to give you."], button: "Go on" },
  { photo: "2", alt: "Sunghoon with his hands pressed to his face, thinking hard", lines: ["He thought really hard."], button: "And then?" },
  { photo: "3", alt: "Sunghoon pouting, looking down", lines: ["Nothing…."], button: "Oh no" },
  { photo: "4", alt: "Sunghoon making a heart with his arms", lines: ["Then he decided to offer you", "what's most precious to him."], button: "Who?" },
  { photo: "5", alt: "Sunghoon with his hands on his head, ready", lines: ["Ready?"], button: "Ready!" },
  { photo: "6", alt: "Sunghoon making a heart over his head", lines: ["IT'S SUNOO!!!!", "He's all yours!!!"], button: "Wait, really?", big: true },
];

const CONTRACT = 6;

const SONG = "/assets/audios/oneandonly.mp3";

// Plays "One and Only" while the gift is open. The party music is paused
// meanwhile, and picks up again when the gift closes.
function useSong() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const others = [...document.querySelectorAll("audio")].filter((a) => a !== player && !a.paused);
    others.forEach((a) => a.pause());
    // The gift was opened with a tap, so this is allowed; if not, the button below starts it.
    player.play().catch(() => {});

    let resume = false;
    function onVisibility() {
      if (!player) return;
      if (document.hidden) {
        resume = !player.paused;
        player.pause();
      } else if (resume) {
        player.play().catch(() => {});
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      player.pause();
      others.forEach((a) => a.play().catch(() => {}));
    };
  }, []);

  return { audio, playing, setPlaying };
}

export default function SunghoonGift({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const { audio, playing, setPlaying } = useSong();

  return (
    <div className="sg" data-step={step}>
      <audio ref={audio} src={SONG} preload="auto" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className="sg-exit" onClick={onClose}>
        Back to the table
      </button>
      <button type="button" className="sg-sound" onClick={() => (playing ? audio.current?.pause() : audio.current?.play())}>
        {playing ? "🔊" : "🔇"}
      </button>
      {step < CONTRACT ? (
        <Beat key={step} beat={BEATS[step]} index={step} onNext={() => setStep(step + 1)} />
      ) : (
        <Contract onClose={onClose} />
      )}
    </div>
  );
}

function Photo({ name, alt, priority }: { name: string; alt: string; priority?: boolean }) {
  return (
    <div className="sg-photo">
      <span className="sg-tape" aria-hidden />
      <div className="sg-frame">
        <Image src={`/assets/sunghoon_gift/${name}.jpeg`} alt={alt} fill sizes="(max-width: 600px) 70vw, 300px" priority={priority} />
      </div>
    </div>
  );
}

function Beat({ beat, index, onNext }: { beat: (typeof BEATS)[number]; index: number; onNext: () => void }) {
  return (
    <div className={beat.big ? "sg-beat is-big" : "sg-beat"}>
      {beat.big && (
        <div className="sg-hearts" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} style={{ left: `${6 + ((i * 29) % 88)}%`, animationDelay: `${(i % 6) * 0.25}s`, fontSize: `${14 + ((i * 7) % 14)}px` }}>
              {i % 3 ? "💗" : "✨"}
            </span>
          ))}
        </div>
      )}
      <Photo name={beat.photo} alt={beat.alt} priority={index < 2} />
      <div className="sg-words">
        <p className="sg-line">
          {beat.lines.map((line, i) => (
            <span key={i} style={{ animationDelay: `${0.5 + i * 0.7}s` }}>
              {line}
            </span>
          ))}
        </p>
        <button type="button" className="sg-next" autoFocus onClick={onNext} style={{ animationDelay: `${0.9 + beat.lines.length * 0.7}s` }}>
          {beat.button}
        </button>
      </div>
    </div>
  );
}

function Contract({ onClose }: { onClose: () => void }) {
  const pad = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [inked, setInked] = useState(false);
  const [sealed, setSealed] = useState(false);

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = pad.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height };
  }

  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (sealed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = point(e);
    draw(last.current, last.current);
  }

  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!last.current) return;
    const next = point(e);
    draw(last.current, next);
    last.current = next;
  }

  function draw(from: { x: number; y: number }, to: { x: number; y: number }) {
    const ctx = pad.current?.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#1b2a5c";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x + 0.01, to.y);
    ctx.stroke();
    setInked(true);
  }

  function clear() {
    const canvas = pad.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setInked(false);
  }

  return (
    <div className="sg-contract">
      <div className="sg-watching">
        <Photo name="7" alt="Sunghoon watching you very closely through a sheet of glass" />
        <p>He&apos;s watching.</p>
      </div>

      <article className={sealed ? "sg-paper is-sealed" : "sg-paper"}>
        <h2>The Sunoo Sharing Agreement</h2>
        <p className="sg-small">(only if you promise to share with Sunghoon :)</p>
        <ol>
          <li>
            I, <b>Mercy</b>, accept Sunoo as a birthday gift, with love.
          </li>
          <li>I will share him with Sunghoon, whenever Sunghoon asks.</li>
          <li>I will keep him fed, warm and smiling.</li>
        </ol>
        <p className="sg-sign-hint">Sign here, he can&apos;t trust anyone with Sunoo otherwise. ✕</p>
        <canvas
          ref={pad}
          className="sg-pad"
          width={600}
          height={200}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
          aria-label="Signature area. Draw your signature here."
        />
        <div className="sg-witness">
          <span>Witnessed by</span>
          <i>Sunghoon</i>
        </div>
        {sealed && (
          <div className="sg-stamp" aria-hidden>
            DEAL!
          </div>
        )}
      </article>

      {!sealed ? (
        <div className="sg-actions">
          <button type="button" className="sg-ghost" onClick={clear} disabled={!inked}>
            Clear
          </button>
          <button type="button" className="sg-next is-ready" onClick={() => setSealed(true)} disabled={!inked}>
            Seal the deal
          </button>
        </div>
      ) : (
        <div className="sg-done">
          <p>Sunghoon trusts you now. Sunoo is yours (on weekends, shared). 🫶</p>
          <button type="button" className="sg-next is-ready" autoFocus onClick={onClose}>
            Back to the table
          </button>
        </div>
      )}
    </div>
  );
}
