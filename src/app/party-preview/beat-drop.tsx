import { useEffect, useRef, useState, type PointerEvent } from "react";

// The same grid as the basketball court, so both machines are the same size.
const W = 320;
const H = 440;
const LANE = W / 4;
const HIT_Y = 372;
/** Seconds a note takes to fall from the top to the line. */
const FALL = 1.6;
/** Seconds of empty highway before the song starts. */
const LEAD = 2.2;
/** Beats per minute of the drum track, and how many four-beat bars it runs. */
const BEAT = 60 / 104;
const BARS = 26;
const ROUND = BARS * 4 * BEAT;
const PERFECT = 0.07;
const GREAT = 0.15;
const BEST_KEY = "heeseung-beat-best";

const LANES = [
  { key: "ArrowLeft", arrow: "←", drum: "KICK", color: "#ff4d6d" },
  { key: "ArrowDown", arrow: "↓", drum: "SNARE", color: "#ffd34d" },
  { key: "ArrowUp", arrow: "↑", drum: "CLAP", color: "#7dffb2" },
  { key: "ArrowRight", arrow: "→", drum: "HAT", color: "#8fd3ff" },
];

type Note = { time: number; lane: number; done?: "hit" | "miss" };

type Game = {
  notes: Note[];
  score: number;
  combo: number;
  maxCombo: number;
  perfect: number;
  great: number;
  miss: number;
  pressed: number[];
  pop: { text: string; color: string; at: number };
};

type Run = { ctx: AudioContext; noise: AudioBuffer; startAt: number };
type Phase = "ready" | "playing" | "over";

function newGame(notes: Note[]): Game {
  return { notes, score: 0, combo: 0, maxCombo: 0, perfect: 0, great: 0, miss: 0, pressed: [-9, -9, -9, -9], pop: { text: "", color: "#fff", at: -9 } };
}

// The drum parts, one string per bar of eight half-beats.
// K = kick, S = snare, C = clap, H = hat, - = rest.
const EASY = ["K-S-K-S-", "K-S-KKS-", "K-C-K-C-", "K-S-K-CH"];
const BUSY = ["K-SHKKS-", "KHSHKHC-", "K-CKK-SH", "KKS-K-CC"];
const LANE_OF: Record<string, number> = { K: 0, S: 1, C: 2, H: 3 };

function chart(): Note[] {
  const notes: Note[] = [];
  for (let bar = 0; bar < BARS; bar++) {
    const part = bar < 10 ? EASY : BUSY;
    [...part[bar % part.length]].forEach((drum, step) => {
      if (drum !== "-") notes.push({ time: (bar * 4 + step / 2) * BEAT, lane: LANE_OF[drum] });
    });
  }
  return notes;
}

// ---------- The drum machine ----------
// Every sound is made on the spot, so there are no audio files to load.

function envelope(ctx: AudioContext, at: number, level: number, length: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  gain.connect(ctx.destination);
  return gain;
}

function tone(ctx: AudioContext, at: number, type: OscillatorType, from: number, to: number, level: number, length: number) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  osc.connect(envelope(ctx, at, level, length));
  osc.start(at);
  osc.stop(at + length);
}

function hiss(run: Run, at: number, type: BiquadFilterType, pitch: number, level: number, length: number) {
  const source = run.ctx.createBufferSource();
  source.buffer = run.noise;
  const filter = run.ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = pitch;
  source.connect(filter).connect(envelope(run.ctx, at, level, length));
  source.start(at);
  source.stop(at + length);
}

function drum(run: Run, lane: number, at = run.ctx.currentTime) {
  if (lane === 0) {
    tone(run.ctx, at, "sine", 160, 42, 1, 0.35);
  } else if (lane === 1) {
    tone(run.ctx, at, "triangle", 220, 130, 0.5, 0.14);
    hiss(run, at, "highpass", 1400, 0.7, 0.2);
  } else if (lane === 2) {
    // A clap is a few quick bursts, one after another.
    for (const delay of [0, 0.012, 0.026]) hiss(run, at + delay, "bandpass", 1500, 0.9, 0.12);
  } else {
    hiss(run, at, "highpass", 7500, 0.5, 0.08);
  }
}

// A quiet count and bass line underneath, to keep time by. The drums are hers to play.
function backing(run: Run) {
  const notes = [55, 55, 65.4, 49];
  for (let beat = -4; beat < BARS * 4; beat++) {
    const at = run.startAt + beat * BEAT;
    if (at < run.ctx.currentTime) continue;
    hiss(run, at, "highpass", 9000, 0.08, 0.04);
    if (beat < 0) continue;
    const bass = notes[Math.floor(beat / 4) % notes.length];
    tone(run.ctx, at + BEAT / 2, "triangle", bass * 2, bass * 2, 0.22, BEAT * 0.45);
  }
}

function draw(c: CanvasRenderingContext2D, game: Game, now: number, best: number) {
  const back = c.createLinearGradient(0, 0, 0, H);
  back.addColorStop(0, "#0b0314");
  back.addColorStop(1, "#2a0716");
  c.fillStyle = back;
  c.fillRect(0, 0, W, H);
  c.textAlign = "center";
  c.textBaseline = "middle";

  LANES.forEach((lane, i) => {
    const x = i * LANE;
    const lit = Math.max(0, 1 - (now - game.pressed[i]) / 0.18);
    c.fillStyle = lane.color;
    c.globalAlpha = 0.05 + lit * 0.25;
    c.fillRect(x + 2, 0, LANE - 4, H);
    c.globalAlpha = 1;
    // The pad to tap.
    c.strokeStyle = lane.color;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(x + 8, HIT_Y - 22, LANE - 16, 44, 12);
    c.globalAlpha = 0.25 + lit * 0.6;
    c.fill();
    c.globalAlpha = 1;
    c.stroke();
    c.fillStyle = "#ffffffaa";
    c.font = "700 22px system-ui, sans-serif";
    c.fillText(lane.arrow, x + LANE / 2, HIT_Y);
    c.font = "700 11px monospace";
    c.fillText(lane.drum, x + LANE / 2, HIT_Y + 40);
  });

  for (const note of game.notes) {
    if (note.done === "hit") continue;
    const y = HIT_Y - ((note.time - now) / FALL) * HIT_Y;
    if (y < -24 || y > H + 24) continue;
    const lane = LANES[note.lane];
    const x = note.lane * LANE;
    c.globalAlpha = note.done ? 0.3 : 1;
    c.fillStyle = lane.color;
    c.beginPath();
    c.roundRect(x + 10, y - 17, LANE - 20, 34, 10);
    c.fill();
    c.fillStyle = "#14050b";
    c.font = "700 22px system-ui, sans-serif";
    c.fillText(lane.arrow, x + LANE / 2, y + 1);
    c.globalAlpha = 1;
  }

  c.fillStyle = "#050207dd";
  c.fillRect(0, 0, W, 44);
  c.font = "700 9px monospace";
  c.fillStyle = "#ffffff99";
  c.fillText("SCORE", 62, 11);
  c.fillText("COMBO", W / 2, 11);
  c.fillText("BEST", W - 62, 11);
  c.font = "700 20px monospace";
  c.fillStyle = "#ffd34d";
  c.fillText(String(game.score), 62, 30);
  c.fillStyle = "#7dffb2";
  c.fillText(String(game.combo), W / 2, 30);
  c.fillStyle = "#8fd3ff";
  c.fillText(String(best), W - 62, 30);

  const age = now - game.pop.at;
  if (age >= 0 && age < 0.6) {
    c.globalAlpha = 1 - age / 0.6;
    c.fillStyle = game.pop.color;
    c.font = "700 30px monospace";
    c.fillText(game.pop.text, W / 2, 290 - age * 30);
    c.globalAlpha = 1;
  }
  if (now < 0) {
    c.fillStyle = "#fff";
    c.font = "700 34px monospace";
    c.fillText("GET READY", W / 2, 200);
  }
}

// Where the song is right now, allowing for the delay before sound is heard.
function songTime(run: Run) {
  return run.ctx.currentTime - run.startAt - (run.ctx.outputLatency || 0);
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

// The rhythm machine: tap each lane (or press its arrow key) as the note lands.
export default function BeatDrop({ onBack, onRound }: { onBack: () => void; onRound: (playing: boolean) => void }) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [result, setResult] = useState({ score: 0, perfect: 0, great: 0, miss: 0, maxCombo: 0, record: false });
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>(newGame([]));
  const run = useRef<Run | null>(null);
  const best = useRef(0);
  /** The page's own music, paused for the round. */
  const paused = useRef<HTMLAudioElement[]>([]);

  function stop() {
    if (run.current) onRound(false);
    run.current?.ctx.close().catch(() => {});
    run.current = null;
    paused.current.forEach((a) => {
      if (a.isConnected) a.play().catch(() => {});
    });
    paused.current = [];
  }

  function finish() {
    const g = game.current;
    const record = g.score > best.current;
    if (record) {
      best.current = g.score;
      try {
        localStorage.setItem(BEST_KEY, String(g.score));
      } catch {
        // Private browsing: the best score just isn't remembered.
      }
    }
    setResult({ score: g.score, perfect: g.perfect, great: g.great, miss: g.miss, maxCombo: g.maxCombo, record });
    setPhase("over");
    stop();
  }

  function judge(text: "PERFECT" | "GREAT" | "MISS", now: number) {
    const g = game.current;
    if (text === "MISS") {
      g.miss += 1;
      g.combo = 0;
    } else {
      g[text === "PERFECT" ? "perfect" : "great"] += 1;
      g.combo += 1;
      g.maxCombo = Math.max(g.maxCombo, g.combo);
      g.score += (text === "PERFECT" ? 100 : 60) + Math.min(g.combo, 50);
    }
    g.pop = { text, color: text === "PERFECT" ? "#ffd34d" : text === "GREAT" ? "#7dffb2" : "#ff6b6b", at: now };
  }

  function hit(lane: number) {
    const current = run.current;
    if (!current) return;
    // A phone call or a locked screen can leave the sound suspended.
    if (current.ctx.state !== "running") current.ctx.resume().catch(() => {});
    const now = songTime(current);
    const g = game.current;
    g.pressed[lane] = now;
    const note = g.notes.find((n) => !n.done && n.lane === lane && Math.abs(n.time - now) <= GREAT);
    if (note) {
      note.done = "hit";
      drum(current, lane);
      judge(Math.abs(note.time - now) <= PERFECT ? "PERFECT" : "GREAT", now);
    } else {
      // Tapping at nothing breaks the combo, so mashing every lane doesn't pay.
      g.combo = 0;
    }
  }

  // The frame loop and the keyboard outlive each render, so they call through here.
  const latest = useRef({ hit, judge, finish, stop });
  useEffect(() => {
    latest.current = { hit, judge, finish, stop };
  });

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
    function tick() {
      const current = run.current;
      const g = game.current;
      let now = -LEAD;
      if (current) {
        now = songTime(current);
        for (const note of g.notes) {
          if (!note.done && now - note.time > GREAT) {
            note.done = "miss";
            latest.current.judge("MISS", now);
          }
        }
        draw(c!, g, now, best.current);
        if (now > ROUND + 0.5) latest.current.finish();
      } else {
        // Between rounds the highway is empty.
        draw(c!, newGame([]), 0, best.current);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);

    function onKey(event: KeyboardEvent) {
      const lane = LANES.findIndex((l) => l.key === event.key);
      if (lane < 0 || !run.current) return;
      event.preventDefault();
      if (!event.repeat) latest.current.hit(lane);
    }
    // Suspending the sound stops its clock, so the notes wait too.
    function onVisibility() {
      const ctx = run.current?.ctx;
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      latest.current.stop();
    };
  }, []);

  function start() {
    // Made and resumed straight from the tap, which phones insist on.
    const ctx = new AudioContext();
    ctx.resume().catch(() => {});
    // Lets an iPhone play this even with its silent switch on.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    // Half a second of white noise, the raw material of the snare, clap and hat.
    const noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // Long enough a lead for the four-beat count-in.
    const next: Run = { ctx, noise, startAt: ctx.currentTime + LEAD + BEAT };
    run.current = next;
    onRound(true);
    paused.current = [...document.querySelectorAll("audio")].filter((a) => !a.paused);
    paused.current.forEach((a) => a.pause());
    game.current = newGame(chart());
    backing(next);
    setPhase("playing");
  }

  // Anywhere in a lane counts, and two thumbs can tap at once.
  function press(event: PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    hit(Math.min(3, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * 4))));
  }

  return (
    <div className="ha">
      <button type="button" className="ha-exit" onClick={onBack}>
        ← Arcade
      </button>
      <p className="ha-marquee">
        <span>Ace Zone</span>
        Bambi Beats
      </p>

      <div className="ha-screen">
        <canvas ref={canvas} role="application" aria-label="Rhythm game. Press the arrow keys as the notes land." onPointerDown={press} />

        {phase !== "playing" && (
          <div className="ha-panel" aria-live="polite">
            {phase === "over" ? (
              <>
                <h2>{result.record ? "New high score! 🏆" : "Song over!"}</h2>
                <p className="ha-score">{result.score}</p>
                <p>
                  Perfect {result.perfect} · Great {result.great} · Miss {result.miss}
                </p>
                <p>Best combo: {result.maxCombo}</p>
              </>
            ) : (
              <>
                <h2>Feel the beat</h2>
                <p>You are the drummer. Tap a lane as its note reaches the pad (or use the arrow keys) and the drum plays. Turn your
                  sound up!</p>
              </>
            )}
            <button type="button" className="ha-start" onClick={start}>
              {phase === "ready" ? "▶ Start" : "↻ Play again"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
