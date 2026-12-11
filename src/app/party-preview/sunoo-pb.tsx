import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { GiftSong, useSong } from "./gift-song";
import "./sunoo-pb.css";

// ---------- The photo strip ----------

type FrameId = "noir" | "rose" | "player";

const FRAMES: { id: FrameId; name: string; blurb: string }[] = [
  { id: "noir", name: "Midnight Noir", blurb: "Black, gold and bats" },
  { id: "rose", name: "Blood Rose", blurb: "Crimson, cream and roses" },
  { id: "player", name: "Now Playing", blurb: "Drunk-Dazed, on repeat" },
];

// One strip: three photos in 4:3, stacked.
const W = 600;
const H = 1800;
const SLOT_X = 40;
const SLOT_W = 520;
const SLOT_H = 390;
const SLOT_Y = [220, 650, 1080];

const BAT = "M50 14 L54 8 L56 16 Q75 0 100 6 Q86 12 86 26 Q76 18 70 28 Q62 22 56 30 L50 36 L44 30 Q38 22 30 28 Q24 18 14 26 Q14 12 0 6 Q25 0 44 16 L46 8Z";

type Ctx = CanvasRenderingContext2D;

function bat(ctx: Ctx, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x - 50 * size, y - 18 * size);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(BAT));
  ctx.restore();
}

function rose(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#00000066";
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 5; a += 0.2) {
    const radius = (a / (Math.PI * 5)) * r * 0.85;
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
  }
  ctx.stroke();
  ctx.restore();
}

function text(ctx: Ctx, value: string, x: number, y: number, font: string, color: string, spacing = 0) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // Letter spacing isn't in every browser; the text still draws without it.
  (ctx as Ctx & { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  ctx.fillText(value, x, y);
  (ctx as Ctx & { letterSpacing?: string }).letterSpacing = "0px";
}

function slots(ctx: Ctx, photos: (HTMLImageElement | null)[], border: string, borderWidth: number, filter = "none") {
  photos.forEach((photo, i) => {
    const y = SLOT_Y[i];
    if (photo) {
      ctx.save();
      ctx.filter = filter;
      ctx.drawImage(photo, SLOT_X, y, SLOT_W, SLOT_H);
      ctx.restore();
    } else {
      ctx.fillStyle = "#ffffff18";
      ctx.fillRect(SLOT_X, y, SLOT_W, SLOT_H);
      text(ctx, String(i + 1), SLOT_X + SLOT_W / 2, y + SLOT_H / 2 + 40, "700 120px Georgia, serif", "#ffffff33");
    }
    ctx.strokeStyle = border;
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(SLOT_X - borderWidth / 2, y - borderWidth / 2, SLOT_W + borderWidth, SLOT_H + borderWidth);
  });
}

function drawStrip(ctx: Ctx, frame: FrameId, photos: (HTMLImageElement | null)[], date: string) {
  if (frame === "noir") {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0a0409");
    bg.addColorStop(1, "#1d0913");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#d9b45a";
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#d9b45a88";
    ctx.strokeRect(28, 28, W - 56, H - 56);
    bat(ctx, 78, 92, 0.6, "#d9b45a");
    bat(ctx, W - 78, 92, 0.6, "#d9b45a");
    text(ctx, "HAPPY BIRTHDAY", W / 2, 96, "700 42px Georgia, serif", "#f6dc94", 6);
    text(ctx, "Mercy", W / 2, 180, "italic 700 84px Georgia, serif", "#fb7185");
    slots(ctx, photos, "#d9b45a", 5);
    text(ctx, "THE BLOODY BIRTHDAY PARTY", W / 2, 1546, "700 26px Georgia, serif", "#f6dc94", 4);
    text(ctx, "with love, Sunoo ♥", W / 2, 1618, "italic 44px Georgia, serif", "#f3e6cf");
    [150, 300, 450].forEach((x) => bat(ctx, x, 1690, 0.5, "#d9b45a88"));
    text(ctx, date, W / 2, 1752, "24px Georgia, serif", "#d9b45a", 3);
  } else if (frame === "rose") {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#74112a");
    bg.addColorStop(1, "#2a0410");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // A cream border around each photo, like a printed picture.
    ctx.save();
    ctx.shadowColor = "#000a";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#f6e8d0";
    SLOT_Y.forEach((y) => ctx.fillRect(SLOT_X - 16, y - 16, SLOT_W + 32, SLOT_H + 32));
    ctx.restore();
    slots(ctx, photos, "#d8c6a6", 2);
    [
      [44, 44],
      [W - 44, 44],
      [44, H - 44],
      [W - 44, H - 44],
    ].forEach(([x, y], i) => rose(ctx, x, y, 38, i % 2 ? "#1a0b14" : "#b3182a"));
    [120, 260, 340, 480].forEach((x, i) => rose(ctx, x, i % 2 ? 30 : 56, 20, i % 2 ? "#b3182a" : "#1a0b14"));
    text(ctx, "Happy Birthday", W / 2, 128, "italic 700 58px Georgia, serif", "#f6e8d0");
    text(ctx, "Mercy", W / 2, 204, "italic 700 70px Georgia, serif", "#ffd1d8");
    text(ctx, "with love, Sunoo ♥", W / 2, 1566, "italic 48px Georgia, serif", "#f6e8d0");
    text(ctx, date, W / 2, 1632, "24px Georgia, serif", "#e8b4be", 3);
    [140, 230, 300, 370, 460].forEach((x, i) => rose(ctx, x, 1722 + (i % 2) * 14, 22, i % 2 ? "#1a0b14" : "#b3182a"));
  } else {
    // A music-player strip: the three photos, then a "now playing" bar.
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#7a2316");
    bg.addColorStop(1, "#431009");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#12080a";
    ctx.beginPath();
    ctx.roundRect(22, 22, W - 44, H - 44, 44);
    ctx.fill();
    text(ctx, "HAPPY BIRTHDAY", W / 2, 96, "700 40px Arial, sans-serif", "#f3e6cf", 6);
    text(ctx, "Mercy", W / 2, 176, "italic 700 80px Georgia, serif", "#ff9aa8");
    slots(ctx, photos, "#00000000", 0);
    // Title and artist.
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "700 20px Arial, sans-serif";
    ctx.fillStyle = "#ffffff99";
    ctx.fillText("from Sunoo ♥", SLOT_X, 1520);
    ctx.font = "700 38px Arial, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Drunk-Dazed", SLOT_X, 1570);
    ctx.font = "26px Arial, sans-serif";
    ctx.fillStyle = "#ffffffaa";
    ctx.fillText("ENHYPEN", SLOT_X, 1608);
    // Progress bar.
    ctx.fillStyle = "#ffffff44";
    ctx.fillRect(SLOT_X, 1640, SLOT_W, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(SLOT_X, 1640, SLOT_W * 0.56, 6);
    ctx.font = "18px Arial, sans-serif";
    ctx.fillStyle = "#ffffff88";
    ctx.fillText("2:08", SLOT_X, 1676);
    ctx.textAlign = "right";
    ctx.fillText("-1:38", SLOT_X + SLOT_W, 1676);
    // Controls: previous, pause, next.
    const cy = 1722;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(W / 2 - 9, cy - 20, 8, 40);
    ctx.fillRect(W / 2 + 3, cy - 20, 8, 40);
    ctx.fillStyle = "#ffffff66";
    [-1, 1].forEach((d) => {
      const x = W / 2 + d * 110;
      ctx.beginPath();
      ctx.moveTo(x + d * 18, cy - 16);
      ctx.lineTo(x + d * 18, cy + 16);
      ctx.lineTo(x - d * 4, cy);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + d * 2, cy - 16);
      ctx.lineTo(x + d * 2, cy + 16);
      ctx.lineTo(x - d * 20, cy);
      ctx.closePath();
      ctx.fill();
    });
    text(ctx, date, W / 2, 1768, "18px Arial, sans-serif", "#ffffff66", 2);
  }
}

function dateText() {
  return new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

// An empty strip in a frame, for choosing between them.
function FrameThumb({ frame, label }: { frame: FrameId; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawStrip(ctx, frame, [null, null, null], dateText());
  }, [frame]);
  return <canvas ref={canvas} width={W} height={H} aria-label={label} role="img" />;
}

// Crops anything to 4:3, the shape of the slots, optionally flipped like a mirror.
function toSlot(source: CanvasImageSource, width: number, height: number, mirror: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 600;
  const ctx = canvas.getContext("2d")!;
  const crop = width / height > 4 / 3 ? { w: height * (4 / 3), h: height } : { w: width, h: width * (3 / 4) };
  if (mirror) {
    ctx.translate(800, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, (width - crop.w) / 2, (height - crop.h) / 2, crop.w, crop.h, 0, 0, 800, 600);
  return canvas.toDataURL("image/jpeg", 0.92);
}

function load(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

// ---------- The gift ----------

type Step = "camera" | "booth" | "frames" | "inside" | "shoot";

export default function SunooGift({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>("camera");
  const [frame, setFrame] = useState<FrameId>("noir");
  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null]);
  const song = useSong("/assets/audios/polaroidlove.mp3");

  // The booth plays by itself and shows the frames. The curtain scene waits to be sent on.
  useEffect(() => {
    if (step !== "booth") return;
    const timer = setTimeout(() => setStep("frames"), 4600);
    return () => clearTimeout(timer);
  }, [step]);

  return (
    <div className="pb" data-step={step}>
      <GiftSong song={song} className="pb-sound" />
      {step === "camera" && <VintageCamera onGo={() => setStep("booth")} />}
      {step === "booth" && <Booth />}
      {step === "frames" && (
        <Frames
          onPick={(id) => {
            setFrame(id);
            setPhotos([null, null, null]);
            setStep("inside");
          }}
        />
      )}
      {step === "inside" && <Inside onSit={() => setStep("shoot")} />}
      {step === "shoot" && (
        <Shoot frame={frame} photos={photos} setPhotos={setPhotos} onFrames={() => setStep("frames")} onClose={onClose} />
      )}
      {step !== "shoot" && (
        <button type="button" className="pb-exit" onClick={onClose}>
          Back to the table
        </button>
      )}
    </div>
  );
}

// ---------- 1: the vintage camera ----------

function VintageCamera({ onGo }: { onGo: () => void }) {
  return (
    <div className="pb-screen pb-intro">
      <div className="cam" aria-hidden>
        <svg viewBox="0 0 260 230">
          <defs>
            <linearGradient id="cam-leather" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3a241a" />
              <stop offset="1" stopColor="#170b07" />
            </linearGradient>
            <linearGradient id="cam-chrome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fbfbfd" />
              <stop offset="0.45" stopColor="#9c9fab" />
              <stop offset="0.55" stopColor="#d9dbe3" />
              <stop offset="1" stopColor="#5e606b" />
            </linearGradient>
            <radialGradient id="cam-glass" cx="0.38" cy="0.35" r="0.75">
              <stop offset="0" stopColor="#7d9dd8" />
              <stop offset="0.3" stopColor="#25346b" />
              <stop offset="0.75" stopColor="#0a0d22" />
              <stop offset="1" stopColor="#000" />
            </radialGradient>
            <radialGradient id="cam-bulb">
              <stop offset="0" stopColor="#fff" />
              <stop offset="0.4" stopColor="#ffe9a8" stopOpacity="0.9" />
              <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
            </radialGradient>
            <pattern id="cam-grain" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="0.8" fill="#ffffff14" />
              <circle cx="4.5" cy="4.5" r="0.8" fill="#00000040" />
            </pattern>
          </defs>

          {/* The strap hangs from both sides. */}
          <path className="cam-strap" d="M26 92 C-6 150 -6 200 40 224 M234 92 C266 150 266 200 220 224" stroke="#6b3a22" strokeWidth="9" fill="none" strokeLinecap="round" />
          <ellipse cx="130" cy="214" rx="96" ry="8" fill="#0007" />

          {/* The leather body. */}
          <rect x="20" y="66" width="220" height="130" rx="14" fill="url(#cam-leather)" />
          <rect x="20" y="66" width="220" height="130" rx="14" fill="url(#cam-grain)" />
          <rect x="20" y="66" width="220" height="130" rx="14" fill="none" stroke="#6b4a2c" strokeWidth="1.5" />
          <rect x="20" y="150" width="220" height="3" fill="url(#cam-chrome)" opacity="0.9" />
          <rect x="20" y="186" width="220" height="3" fill="url(#cam-chrome)" opacity="0.9" />

          {/* The chrome top plate with its viewfinder, dial and shutter button. */}
          <path d="M20 62 Q20 46 36 46 H224 Q240 46 240 62 V82 H20Z" fill="url(#cam-chrome)" />
          <rect x="40" y="52" width="52" height="22" rx="4" fill="#0b1226" stroke="#4a4d5a" strokeWidth="2" />
          <rect x="44" y="55" width="22" height="6" rx="2" fill="#fff" opacity="0.35" />
          <circle cx="152" cy="62" r="13" fill="url(#cam-chrome)" stroke="#4a4d5a" />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M152 52 v4" stroke="#2a2b33" strokeWidth="1.5" transform={`rotate(${i * 30} 152 62)`} />
          ))}
          <circle cx="152" cy="62" r="4" fill="#2a2b33" />
          <g className="cam-lever">
            <path d="M200 50 L222 38" stroke="url(#cam-chrome)" strokeWidth="5" strokeLinecap="round" />
            <circle cx="224" cy="37" r="4.5" fill="#b0b3bf" />
          </g>
          <circle cx="188" cy="48" r="9" fill="url(#cam-chrome)" stroke="#4a4d5a" />
          <circle className="cam-button" cx="188" cy="46" r="5.5" fill="#b3182a" />

          {/* The flash bulb on top, which glows once. */}
          <path d="M104 46 Q104 28 118 28 Q132 28 132 46Z" fill="#e8e4d8" stroke="#8b8d97" />
          <circle className="cam-glow" cx="118" cy="38" r="40" fill="url(#cam-bulb)" />

          {/* The lens: rings of chrome and black, then deep blue glass. */}
          <circle cx="130" cy="130" r="54" fill="url(#cam-chrome)" />
          <circle cx="130" cy="130" r="48" fill="#0c0c10" />
          <g className="cam-ring">
            <circle cx="130" cy="130" r="45" fill="none" stroke="#7b7d89" strokeWidth="5" strokeDasharray="2 5" />
          </g>
          <circle cx="130" cy="130" r="38" fill="url(#cam-chrome)" />
          <circle cx="130" cy="130" r="34" fill="#0c0c10" />
          <circle cx="130" cy="130" r="28" fill="url(#cam-glass)" />
          <circle cx="130" cy="130" r="14" fill="none" stroke="#5b6bb0" strokeOpacity="0.5" />
          <ellipse cx="118" cy="116" rx="9" ry="5" transform="rotate(-35 118 116)" fill="#fff" opacity="0.7" />
          <circle cx="146" cy="146" r="3" fill="#9fb4ff" opacity="0.6" />

          <rect x="30" y="160" width="46" height="18" rx="3" fill="url(#cam-chrome)" />
          <text x="53" y="173" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="Georgia, serif" fill="#2a2b33">SUNOO·35</text>
          <circle cx="212" cy="168" r="8" fill="#b3182a" stroke="#e8e4d8" strokeWidth="2" />
        </svg>

        {/* The picture that slides out of the camera. */}
        <div className="cam-print">
          <span>♥</span>
        </div>
      </div>

      <p className="pb-kicker">A gift from Sunoo</p>
      <h3 className="pb-title">Sunoo got you a photo booth!</h3>
      <p className="pb-lede">Three poses. Zero excuses. He&apos;s already practising his best face. 📸</p>
      <button type="button" className="pb-go" autoFocus onClick={onGo}>
        Let&apos;s go!
      </button>
    </div>
  );
}

// ---------- 2: the photo booth outside ----------

function Booth() {
  return (
    <div className="pb-screen pb-outside">
      <div className="booth" aria-hidden>
        <svg viewBox="0 0 240 330">
          <defs>
            <linearGradient id="booth-body" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#4a0a18" />
              <stop offset="0.5" stopColor="#8f1426" />
              <stop offset="1" stopColor="#3a0713" />
            </linearGradient>
            <linearGradient id="booth-chrome" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#6e707c" />
              <stop offset="0.5" stopColor="#f4f4f8" />
              <stop offset="1" stopColor="#6e707c" />
            </linearGradient>
            <clipPath id="booth-door">
              <rect x="58" y="112" width="124" height="196" rx="3" />
            </clipPath>
          </defs>
          <ellipse cx="120" cy="320" rx="104" ry="8" fill="#0009" />
          {/* The cabinet. */}
          <rect x="20" y="22" width="200" height="296" rx="8" fill="url(#booth-body)" />
          <rect x="20" y="22" width="200" height="296" rx="8" fill="none" stroke="url(#booth-chrome)" strokeWidth="4" />
          {/* The sign, with bulbs that chase around it. */}
          <rect x="34" y="34" width="172" height="58" rx="6" fill="#120509" stroke="#d9b45a" strokeWidth="3" />
          <text x="120" y="76" textAnchor="middle" fontSize="30" fontWeight="900" fontFamily="Georgia, serif" fill="#f6dc94" letterSpacing="3">PHOTOS</text>
          {Array.from({ length: 18 }, (_, i) => (
            <circle
              key={i}
              className="bulb-light"
              style={{ animationDelay: `${i * 0.12}s` }}
              cx={40 + (i % 9) * 20}
              cy={i < 9 ? 40 : 86}
              r="3.2"
              fill="#ffd36a"
            />
          ))}
          {/* The opening, with the stool seen through it. */}
          <rect x="58" y="112" width="124" height="196" rx="3" fill="#0b0309" />
          <g clipPath="url(#booth-door)">
            <rect className="booth-glow" x="58" y="112" width="124" height="196" fill="#ff7a4a" opacity="0.18" />
            <ellipse cx="120" cy="262" rx="26" ry="6" fill="#2a1018" />
            <rect x="116" y="262" width="8" height="40" fill="#2a1018" />
            <ellipse cx="120" cy="296" rx="22" ry="5" fill="#1a0a10" />
            <rect x="92" y="128" width="56" height="42" rx="3" fill="#1b1030" stroke="#d9b45a" />
            <circle cx="120" cy="149" r="12" fill="#0a0d22" stroke="#9c9fab" strokeWidth="2" />
            <circle cx="115" cy="144" r="3" fill="#fff" opacity="0.6" />
            {/* The two halves of the curtain draw apart. */}
            <g className="curtain-half curtain-half-left">
              <rect x="58" y="112" width="62.5" height="196" fill="#7c1224" />
              {Array.from({ length: 6 }, (_, i) => <rect key={i} x={64 + i * 10} y="112" width="3" height="196" fill="#00000040" />)}
            </g>
            <g className="curtain-half curtain-half-right">
              <rect x="119.5" y="112" width="62.5" height="196" fill="#7c1224" />
              {Array.from({ length: 6 }, (_, i) => <rect key={i} x={125 + i * 10} y="112" width="3" height="196" fill="#00000040" />)}
            </g>
          </g>
          <rect x="54" y="108" width="132" height="204" rx="5" fill="none" stroke="url(#booth-chrome)" strokeWidth="4" />
          {/* The side panel with the coin slot. */}
          <rect x="192" y="140" width="22" height="64" rx="3" fill="#16080c" stroke="url(#booth-chrome)" strokeWidth="2" />
          <rect x="199" y="156" width="8" height="22" rx="2" fill="#000" />
          <text x="203" y="196" textAnchor="middle" fontSize="7" fontWeight="700" fill="#d9b45a">COIN</text>
          <g className="coin">
            <circle cx="203" cy="120" r="7" fill="#f1c24c" stroke="#a8791a" strokeWidth="1.5" />
            <text x="203" y="123" textAnchor="middle" fontSize="8" fontWeight="900" fill="#a8791a">$</text>
          </g>
          <rect x="26" y="140" width="22" height="64" rx="3" fill="#16080c" stroke="#d9b45a" strokeOpacity="0.6" />
          <text x="37" y="158" textAnchor="middle" fontSize="7" fontWeight="700" fill="#f6dc94">3</text>
          <text x="37" y="170" textAnchor="middle" fontSize="6" fill="#f6dc94">POSES</text>
          <text x="37" y="184" textAnchor="middle" fontSize="6" fill="#f6dc94">FOR</text>
          <text x="37" y="196" textAnchor="middle" fontSize="6" fill="#f6dc94">YOU</text>
        </svg>
      </div>
      <p className="pb-kicker pb-say pb-say-1">Step right up…</p>
      <p className="pb-kicker pb-say pb-say-2">Insert coin ✨</p>
    </div>
  );
}

// ---------- 3: choose a frame ----------

function Frames({ onPick }: { onPick: (id: FrameId) => void }) {
  return (
    <div className="pb-screen">
      <p className="pb-kicker">Pick your strip</p>
      <h3 className="pb-title pb-title-small">Which frame suits you?</h3>
      <ul className="pb-frames">
        {FRAMES.map((frame, i) => (
          <li key={frame.id} style={{ animationDelay: `${i * 0.12}s` }}>
            <button type="button" onClick={() => onPick(frame.id)}>
              <FrameThumb frame={frame.id} label={`${frame.name} photo strip, with room for three pictures`} />
              <strong>{frame.name}</strong>
              <small>{frame.blurb}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="pb-small">Each strip holds three pictures</p>
    </div>
  );
}

// ---------- 4: inside the booth ----------

function Inside({ onSit }: { onSit: () => void }) {
  return (
    <div className="pb-screen pb-inside">
      <div className="inside" aria-hidden>
        <div className="inside-wall" />
        <div className="inside-panel">
          {[0, 1, 2].map((i) => (
            <i key={i} style={{ animationDelay: `${0.6 + i * 0.6}s` }} />
          ))}
        </div>
        <div className="inside-lens">
          <span />
        </div>
        <div className="inside-seat" />
        <div className="inside-curtain inside-curtain-left" />
        <div className="inside-curtain inside-curtain-right" />
      </div>
      <p className="pb-kicker pb-say-late">The curtain closes…</p>
      <p className="pb-lede pb-say-later">Ready to take a seat?</p>
      <button type="button" className="pb-go pb-say-last" autoFocus onClick={onSit}>
        Take a seat
      </button>
    </div>
  );
}

// ---------- 5: taking the pictures ----------

function Shoot({
  frame,
  photos,
  setPhotos,
  onFrames,
  onClose,
}: {
  frame: FrameId;
  photos: (string | null)[];
  setPhotos: (update: (previous: (string | null)[]) => (string | null)[]) => void;
  onFrames: () => void;
  onClose: () => void;
}) {
  const [camera, setCamera] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const next = photos.indexOf(null);
  const finished = next === -1;

  function put(index: number, url: string) {
    setPhotos((previous) => previous.map((photo, i) => (i === index ? url : photo)));
    setCamera(false);
    setProblem(null);
  }

  async function onImport(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked || next === -1) return;
    try {
      const image = await createImageBitmap(picked, { imageOrientation: "from-image" });
      put(next, toSlot(image, image.width, image.height, false));
    } catch {
      setProblem("That file couldn't be opened. Try another picture.");
    }
  }

  return (
    <div className="pb-shoot">
      <div className="inside-wall" aria-hidden />
      <header className="pb-bar">
        <button type="button" onClick={onClose}>
          ← Back to the table
        </button>
        <span>{finished ? "Your strip is ready!" : `Photo ${next + 1} of 3`}</span>
      </header>

      {finished ? (
        <Finished
          frame={frame}
          photos={photos}
          onRetake={(i) => setPhotos((previous) => previous.map((photo, k) => (k === i ? null : photo)))}
          onFrames={onFrames}
          onClose={onClose}
        />
      ) : (
        <div className="pb-stage">
          <div className="pb-window">
            {camera ? (
              <Camera onShot={(url) => put(next, url)} onCancel={() => setCamera(false)} />
            ) : (
              <div className="pb-waiting">
                <span aria-hidden>✦</span>
                <p>Strike a pose, {next === 0 ? "first one" : next === 1 ? "now another" : "last one"}!</p>
              </div>
            )}
          </div>

          {!camera && (
            <div className="pb-choices">
              <button type="button" className="pb-go" autoFocus onClick={() => setCamera(true)}>
                📷 Take a picture
              </button>
              <button type="button" className="pb-alt" onClick={() => file.current?.click()}>
                🖼️ Import a photo
              </button>
              <input ref={file} type="file" accept="image/*" hidden onChange={onImport} />
            </div>
          )}
          {problem && (
            <p className="pb-problem" role="alert">
              {problem}
            </p>
          )}

          <ol className="pb-thumbs" aria-label="Your pictures so far">
            {photos.map((photo, i) => (
              <li key={i} className={i === next ? "is-next" : ""}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a picture from this device, shown only here */}
                {photo ? <img src={photo} alt={`Photo ${i + 1}`} /> : <span>{i + 1}</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

// The live camera, with a countdown and a single soft flash.
function Camera({ onShot, onCancel }: { onShot: (url: string) => void; onCancel: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"starting" | "live" | "error">(() =>
    "getUserMedia" in (navigator.mediaDevices ?? {}) ? "starting" : "error",
  );
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    // Without a camera API the state above already says so.
    if (!navigator.mediaDevices?.getUserMedia) return;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      .then((opened) => {
        if (cancelled) {
          opened.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = opened;
        if (video.current) {
          video.current.srcObject = opened;
          video.current.play().catch(() => {});
        }
        setStatus("live");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    // The camera light goes off as soon as this closes.
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (count === null) return;
    if (count > 0) {
      const timer = setTimeout(() => setCount(count - 1), 1000);
      return () => clearTimeout(timer);
    }
    const player = video.current;
    if (!player?.videoWidth) {
      setCount(null);
      return;
    }
    const url = toSlot(player, player.videoWidth, player.videoHeight, true);
    setFlash(true);
    const timer = setTimeout(() => onShot(url), 450);
    return () => clearTimeout(timer);
  }, [count, onShot]);

  if (status === "error") {
    return (
      <div className="pb-waiting">
        <span aria-hidden>🚫</span>
        <p>We couldn&apos;t open the camera. Allow camera access in your browser, or import a photo instead.</p>
        <button type="button" className="pb-alt" onClick={onCancel}>
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="pb-live">
      <video ref={video} playsInline muted />
      {status === "starting" && <p className="pb-wait">Opening the camera…</p>}
      {count !== null && count > 0 && (
        <b className="pb-count" key={count}>
          {count}
        </b>
      )}
      {flash && <span className="pb-flash" aria-hidden />}
      <div className="pb-lights" aria-hidden>
        {[3, 2, 1].map((n) => (
          <i key={n} className={count !== null && count <= n ? "is-on" : ""} />
        ))}
      </div>
      {status === "live" && count === null && (
        <div className="pb-live-buttons">
          <button type="button" className="pb-shutter" autoFocus onClick={() => setCount(3)} aria-label="Take the picture in three seconds">
            <i />
          </button>
          <button type="button" className="pb-cancel" onClick={onCancel}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- 6: the finished strip ----------

function Finished({
  frame,
  photos,
  onRetake,
  onFrames,
  onClose,
}: {
  frame: FrameId;
  photos: (string | null)[];
  onRetake: (index: number) => void;
  onFrames: () => void;
  onClose: () => void;
}) {
  const [strip, setStrip] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    Promise.all(photos.map((photo) => load(photo!))).then((images) => {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      drawStrip(canvas.getContext("2d")!, frame, images, dateText());
      if (current) setStrip(canvas.toDataURL("image/png"));
    });
    return () => {
      current = false;
    };
  }, [frame, photos]);

  return (
    <div className="pb-done">
      <div className="pb-strip">
        {strip ? (
          // eslint-disable-next-line @next/next/no-img-element -- made on this device a moment ago
          <img src={strip} alt="Your finished photo strip with three pictures" />
        ) : (
          <p className="pb-wait">Developing your photos…</p>
        )}
      </div>
      <div className="pb-actions">
        <h3 className="pb-title pb-title-small">Look at you!</h3>
        <p className="pb-small">Your photos stay on your device. Nothing is uploaded.</p>
        {strip && (
          <a className="pb-go" href={strip} download="mercy-photo-strip.png">
            ⬇ Download the photo strip
          </a>
        )}
        <div className="pb-retakes">
          <span>Retake:</span>
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" onClick={() => onRetake(i)} aria-label={`Retake photo ${i + 1}`}>
              {i + 1}
            </button>
          ))}
        </div>
        <button type="button" className="pb-alt" onClick={onFrames}>
          Try another frame
        </button>
        <button type="button" className="pb-link" onClick={onClose}>
          Back to the table
        </button>
      </div>
    </div>
  );
}
