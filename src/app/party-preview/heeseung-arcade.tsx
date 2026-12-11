import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import ArcadeRoom, { type Machine } from "./arcade-room";
import BeatDrop from "./beat-drop";
import { GiftSong, useSong } from "./gift-song";
import "./heeseung-arcade.css";

// The court is drawn on a fixed grid and scaled to fit the screen.
const W = 320;
const H = 440;
const MID = W / 2;
const RIM_Y = 156;
const RIM = 31;
/** Where the next ball can turn up. The first one is straight ahead. */
const SPOTS = [
  { x: MID, y: 386 },
  { x: 52, y: 392 },
  { x: 268, y: 392 },
  { x: 92, y: 330 },
  { x: 228, y: 330 },
  { x: 44, y: 342 },
  { x: 276, y: 342 },
];
type Spot = (typeof SPOTS)[number];
/** Balls further up the ramp are further away, so they look smaller. */
const sizeAt = (y: number) => 34 - (386 - y) * 0.12;
const ROUND = 30;
const FLIGHT = 0.85;
/** From this score on, the hoop slides from side to side. */
const MOVES_AT = 8;
const BEST_KEY = "heeseung-hoops-best";

type Ball = {
  t: number;
  to: number;
  from: Spot;
  /** Decided when the ball reaches the hoop. */
  result?: "in" | "rim" | "miss";
  x: number;
  y: number;
  vx: number;
  vy: number;
};

type Game = {
  playing: boolean;
  time: number;
  score: number;
  streak: number;
  hoop: number;
  /** Runs only while the hoop is sliding. */
  sway: number;
  cooldown: number;
  swish: number;
  balls: Ball[];
  spot: Spot;
  pop: { text: string; age: number };
};

type Phase = "ready" | "playing" | "over";

function newGame(playing: boolean): Game {
  return { playing, time: ROUND, score: 0, streak: 0, hoop: MID, sway: 0, cooldown: 0, swish: 0, balls: [], spot: SPOTS[0], pop: { text: "", age: 9 } };
}

// Moves everything on by dt seconds. Returns true on the frame the round ends.
function step(game: Game, dt: number) {
  game.pop.age += dt;
  game.swish = Math.max(0, game.swish - dt);
  if (!game.playing) return false;

  game.time = Math.max(0, game.time - dt);
  game.cooldown -= dt;
  if (game.score >= MOVES_AT) {
    game.sway += dt * (game.time <= 10 ? 2.1 : 1.4);
    game.hoop = MID + Math.sin(game.sway) * 78;
  }

  for (const ball of game.balls) {
    ball.t += dt / FLIGHT;
    if (!ball.result) {
      if (ball.t < 1) {
        const t = ball.t;
        ball.x = ball.from.x + (ball.to - ball.from.x) * t;
        ball.y = ball.from.y + (RIM_Y - ball.from.y) * t - 600 * t * (1 - t);
        continue;
      }
      const off = ball.to - game.hoop;
      const reach = Math.abs(off);
      ball.result = reach <= 24 ? "in" : reach <= 42 ? "rim" : "miss";
      ball.x = ball.to;
      ball.y = RIM_Y;
      if (ball.result === "in") {
        const points = game.time <= 10 ? 3 : 2;
        game.score += points;
        game.streak += 1;
        game.swish = 0.45;
        game.pop = { text: `${reach <= 14 ? "SWISH!" : "NICE!"} +${points}`, age: 0 };
        ball.x = game.hoop + off * 0.3;
        ball.vx = 0;
        ball.vy = 130;
      } else {
        game.streak = 0;
        game.pop = { text: ball.result === "rim" ? "RIMMED OUT" : "MISS", age: 0 };
        ball.vx = ball.result === "rim" ? Math.sign(off) * 150 : (ball.to - ball.from.x) * 0.6;
        ball.vy = ball.result === "rim" ? -220 : 120;
      }
    }
    ball.vy += 900 * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
  }
  game.balls = game.balls.filter((ball) => ball.t < 1.7);

  // A ball already in the air at the buzzer still counts.
  if (game.time === 0 && game.balls.every((ball) => ball.result)) {
    game.playing = false;
    game.balls = [];
    return true;
  }
  return false;
}

function drawBall(c: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number, hot: boolean) {
  c.save();
  c.translate(x, y);
  if (hot) {
    c.shadowColor = "#ffb020";
    c.shadowBlur = 22;
  }
  const skin = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  skin.addColorStop(0, "#ffb067");
  skin.addColorStop(0.6, "#e8701f");
  skin.addColorStop(1, "#8f3a08");
  c.fillStyle = skin;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.shadowBlur = 0;
  c.rotate(spin);
  c.strokeStyle = "#3a1602";
  c.lineWidth = Math.max(1, r * 0.07);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.moveTo(-r, 0);
  c.lineTo(r, 0);
  c.moveTo(0, -r);
  c.lineTo(0, r);
  c.moveTo(-r * 0.7, -r * 0.7);
  c.quadraticCurveTo(0, 0, -r * 0.7, r * 0.7);
  c.moveTo(r * 0.7, -r * 0.7);
  c.quadraticCurveTo(0, 0, r * 0.7, r * 0.7);
  c.stroke();
  c.restore();
}

function draw(c: CanvasRenderingContext2D, game: Game, best: number) {
  const hot = game.streak >= 3;

  const wall = c.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, "#14051f");
  wall.addColorStop(1, "#2a0716");
  c.fillStyle = wall;
  c.fillRect(0, 0, W, H);

  // The ramp the balls roll back down, and the netting at the sides.
  c.fillStyle = "#3b0d16";
  c.beginPath();
  c.moveTo(62, 262);
  c.lineTo(258, 262);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();
  c.strokeStyle = "#ff3b5c55";
  c.lineWidth = 2;
  for (const x of [-120, -40, 40, 120]) {
    c.beginPath();
    c.moveTo(MID + x * 0.6, 262);
    c.lineTo(MID + x * 1.4, H);
    c.stroke();
  }
  c.strokeStyle = "#ffffff14";
  c.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    c.beginPath();
    c.moveTo(0, 40 + i * 24);
    c.lineTo(62, 262);
    c.moveTo(W, 40 + i * 24);
    c.lineTo(258, 262);
    c.stroke();
  }

  // The scoreboard.
  c.fillStyle = "#050207";
  c.fillRect(8, 6, W - 16, 46);
  c.strokeStyle = "#dc2626";
  c.lineWidth = 2;
  c.strokeRect(8, 6, W - 16, 46);
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const cells = [
    { x: 62, label: "TIME", value: Math.ceil(game.time), color: game.time <= 10 ? "#ff4d4d" : "#7dffb2" },
    { x: MID, label: "SCORE", value: game.score, color: "#ffd34d" },
    { x: W - 62, label: "BEST", value: best, color: "#8fd3ff" },
  ];
  for (const cell of cells) {
    c.fillStyle = "#ffffff99";
    c.font = "700 9px monospace";
    c.fillText(cell.label, cell.x, 18);
    c.fillStyle = cell.color;
    c.font = "700 27px monospace";
    c.fillText(String(cell.value).padStart(2, "0"), cell.x, 45);
  }

  // The post and backboard move with the hoop.
  const x = game.hoop;
  c.fillStyle = "#4b4b57";
  c.fillRect(x - 4, 52, 8, 24);
  c.fillStyle = "#f4f6ff";
  c.fillRect(x - 58, 72, 116, 90);
  c.strokeStyle = "#dc2626";
  c.lineWidth = 5;
  c.strokeRect(x - 58, 72, 116, 90);
  c.lineWidth = 3;
  c.strokeRect(x - 24, 112, 48, 38);
  c.fillStyle = "#dc2626";
  c.font = "italic 700 13px Georgia, serif";
  c.fillText("HEESEUNG", x, 94);

  c.strokeStyle = "#a8320c";
  c.lineWidth = 5;
  c.beginPath();
  c.ellipse(x, RIM_Y, RIM, 8, 0, Math.PI, Math.PI * 2);
  c.stroke();

  const falling = game.balls.filter((ball) => ball.result === "in");
  for (const ball of falling) drawBall(c, ball.x, ball.y, 19, ball.t * 5, false);

  // The net stretches when a ball drops through it.
  const drop = 40 + Math.sin((game.swish / 0.45) * Math.PI) * 12;
  c.strokeStyle = "#ffffffcc";
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i <= 6; i++) {
    const top = x - RIM + (i * RIM) / 3;
    for (const lean of [-1, 1]) {
      const next = Math.min(6, Math.max(0, i + lean * 2));
      c.moveTo(top, RIM_Y + 3);
      c.lineTo(x - RIM * 0.55 + (next * RIM * 1.1) / 6, RIM_Y + drop);
    }
  }
  c.stroke();
  c.strokeStyle = "#ff5a1f";
  c.lineWidth = 5;
  c.beginPath();
  c.ellipse(x, RIM_Y, RIM, 8, 0, 0, Math.PI);
  c.stroke();

  for (const ball of game.balls) {
    if (ball.result === "in") continue;
    const size = sizeAt(ball.from.y);
    const r = size + (19 - size) * Math.min(1, ball.t);
    drawBall(c, ball.x, ball.y, r, ball.t * 9, hot);
  }

  // The next ball waiting to be thrown.
  if (!game.playing || (game.cooldown <= 0 && game.time > 0)) {
    c.fillStyle = "#0007";
    c.beginPath();
    const { x: bx, y: by } = game.spot;
    const size = sizeAt(by);
    c.ellipse(bx, by + size + 2, size - 2, 7, 0, 0, Math.PI * 2);
    c.fill();
    drawBall(c, bx, by, size, 0, hot);
  }

  if (game.pop.age < 0.9) {
    c.globalAlpha = 1 - game.pop.age / 0.9;
    c.fillStyle = "#fff";
    c.font = "700 22px monospace";
    c.fillText(game.pop.text, MID, 246 - game.pop.age * 30);
    c.globalAlpha = 1;
  }
  if (hot && game.playing) {
    c.fillStyle = "#ffb020";
    c.font = "700 13px monospace";
    c.fillText(`🔥 ${game.streak} IN A ROW`, MID, H - 12);
  }
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

// Heeseung's gift: a trip to his favourite arcade. First the invitation, then the games.
export default function HeeseungGift({ onClose }: { onClose: () => void }) {
  const song = useSong("/assets/audios/twilight.mp3");
  /** True while Bambi Beats is making its own music. */
  const [drumming, setDrumming] = useState(false);

  function onRound(playing: boolean) {
    setDrumming(playing);
    if (playing) song.pause();
    else song.resume();
  }

  return (
    <>
      {!drumming && <GiftSong song={song} className="ha-sound" />}
      <Visit onClose={onClose} onRound={onRound} />
    </>
  );
}

// The visit itself: the ticket, the arcade and its machines.
function Visit({ onClose, onRound }: { onClose: () => void; onRound: (playing: boolean) => void }) {
  const [at, setAt] = useState<"invite" | "enter" | "floor" | Machine>("invite");
  const toFloor = () => setAt("floor");
  if (at === "hoops") return <Hoops onBack={toFloor} />;
  if (at === "beat") return <BeatDrop onBack={toFloor} onRound={onRound} />;
  if (at !== "invite") return <ArcadeRoom arriving={at === "enter"} onPick={setAt} onClose={onClose} />;

  return (
    <div className="ha ha-invite">
      <button type="button" className="ha-exit" onClick={onClose}>
        Back to the table
      </button>
      <article className="ha-ticket">
        <p className="ha-kicker">Heeseung&apos;s treat</p>
        <h2>A day at Ace Zone</h2>
        <p>
          Heeseung loves gaming, so for your birthday he&apos;s taking you to Ace Zone, the arcade he likes best. The tokens are on
          him, so play every machine you like.
        </p>
        <p className="ha-stub">
          <span>Admit one · Mercy</span>
          <span>🎮 Unlimited plays</span>
        </p>
      </article>
      <button type="button" className="ha-start" autoFocus onClick={() => setAt("enter")}>
        Let&apos;s go 🕹️
      </button>
    </div>
  );
}

// The arcade basketball machine.
function Hoops({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [result, setResult] = useState({ score: 0, record: false });
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>(newGame(false));
  const best = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const scale = Math.min(3, window.devicePixelRatio || 1);
    el.width = W * scale;
    el.height = H * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    best.current = readBest();

    let frame = 0;
    let last = performance.now();
    function tick(now: number) {
      // Capped, so a hidden tab pauses the round instead of skipping to the end.
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (step(game.current, dt)) {
        const score = game.current.score;
        const record = score > best.current;
        if (record) {
          best.current = score;
          try {
            localStorage.setItem(BEST_KEY, String(score));
          } catch {
            // Private browsing: the best score just isn't remembered.
          }
        }
        setResult({ score, record });
        setPhase("over");
      }
      draw(c!, game.current, best.current);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  function start() {
    game.current = newGame(true);
    setPhase("playing");
    canvas.current?.focus({ preventScroll: true });
  }

  function shoot(to: number) {
    const g = game.current;
    if (!g.playing || g.time <= 0 || g.cooldown > 0) return;
    g.cooldown = 0.4;
    const from = g.spot;
    g.balls.push({ t: 0, to: Math.min(W - 20, Math.max(20, to)), from, x: from.x, y: from.y, vx: 0, vy: 0 });
    const others = SPOTS.filter((spot) => spot !== from);
    g.spot = others[Math.floor(Math.random() * others.length)];
  }

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * W, y: ((event.clientY - box.top) / box.height) * H };
  }

  // The ball flies along the line of the swipe, from wherever it is sitting.
  function release(event: PointerEvent<HTMLCanvasElement>) {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const end = point(event);
    const up = from.y - end.y;
    if (up <= 24) return;
    const { x, y } = game.current.spot;
    shoot(x + ((end.x - from.x) / up) * (y - RIM_Y));
  }

  function key(event: KeyboardEvent) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) shoot(MID);
  }

  return (
    <div className="ha">
      <button type="button" className="ha-exit" onClick={onBack}>
        ← Arcade
      </button>
      <p className="ha-marquee">
        <span>Ace Zone</span>
        Bambi Hoops
      </p>

      <div className="ha-screen">
        <canvas
          ref={canvas}
          tabIndex={0}
          role="application"
          aria-label="Basketball court. Press space to shoot toward the middle."
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            touch.current = point(event);
          }}
          onPointerUp={release}
          onPointerCancel={() => (touch.current = null)}
          onKeyDown={key}
        />

        {phase !== "playing" && (
          <div className="ha-panel" aria-live="polite">
            {phase === "ready" ? (
              <>
                <h2>Your turn, birthday girl</h2>
                <p>
                  Heeseung&apos;s put a token in. You have {ROUND} seconds: swipe from wherever the ball is toward the
                  hoop. The last 10 seconds are worth 3 points.
                </p>
              </>
            ) : (
              <>
                <h2>{result.record ? "New high score! 🏆" : "Time's up!"}</h2>
                <p className="ha-score">{result.score}</p>
                <p>
                  🎟️ {result.score} tickets won.{" "}
                  {result.score >= 30 ? "MVP of the arcade!" : result.score >= 14 ? "Nice shooting!" : "That was the warm-up."}{" "}
                  Tokens are on Heeseung, so play as much as you like.
                </p>
              </>
            )}
            <button type="button" className="ha-start" autoFocus onClick={start}>
              {phase === "ready" ? "▶ Start" : "↻ Play again"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
