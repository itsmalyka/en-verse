import { useEffect, useRef, type PointerEvent } from "react";

// The party room, drawn on the reference photo's own 735×490 grid so things sit where they do there.

const spread = (i: number, step: number, range: number) => (i * step) % range;

// Guests as [x of head, y of head, height, shade]. Silhouettes only.
const GUESTS = [
  [304, 298, 120, "#2a1c4a"],
  [334, 270, 150, "#120d24"],
  [364, 268, 155, "#1b1232"],
  [383, 276, 148, "#241638"],
  [399, 270, 140, "#171030"],
  [214, 270, 178, "#150a1e"],
  [30, 264, 176, "#12081a"],
  [62, 280, 80, "#3a1030"],
  [82, 280, 75, "#2a0c28"],
  [478, 265, 150, "#160b24"],
  [567, 275, 130, "#140a20"],
  [614, 268, 125, "#3b1c4a"],
  [640, 264, 150, "#4a1f52"],
] as const;

function Guest({ x, y, tall, fill, i }: { x: number; y: number; tall: number; fill: string; i: number }) {
  const w = tall * 0.17;
  const feet = y + tall;
  return (
    <g className="guest" style={{ animationDelay: `${-spread(i, 7, 20) / 10}s` }} fill={fill}>
      <ellipse cx={x} cy={y} rx={tall * 0.065} ry={tall * 0.08} />
      <path d={`M${x - w} ${y + tall * 0.19} Q${x} ${y + tall * 0.06} ${x + w} ${y + tall * 0.19} L${x + w * 0.9} ${y + tall * 0.55} H${x - w * 0.9}Z`} />
      <path d={`M${x - w * 0.75} ${y + tall * 0.5} H${x - w * 0.05} L${x - w * 0.15} ${feet} H${x - w * 0.7}Z M${x + w * 0.05} ${y + tall * 0.5} H${x + w * 0.75} L${x + w * 0.7} ${feet} H${x + w * 0.15}Z`} />
      {/* Rim light from the pink lamps. */}
      <path d={`M${x + w} ${y + tall * 0.19} L${x + w * 0.9} ${y + tall * 0.55}`} stroke="#ff5fd2" strokeOpacity="0.6" strokeWidth="1.5" />
    </g>
  );
}

function Chandelier({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y - 30} V${y} M${x - 16} ${y} Q${x} ${y + 12} ${x + 16} ${y}`} stroke="#b8860b" strokeWidth="2" fill="none" />
      {[-16, 0, 16].map((dx) => (
        <g key={dx}>
          <circle cx={x + dx} cy={y - 5} r="13" fill="url(#lamp)" />
          <path d={`M${x + dx - 5} ${y} l2 -11 h6 l2 11Z`} fill="#ffe3a3" />
        </g>
      ))}
    </g>
  );
}

function DiscoBall({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <path d={`M${x} 0 V${y - r}`} stroke="#ccc" />
      <circle cx={x} cy={y} r={r * 2.8} fill="url(#flare)" />
      <circle cx={x} cy={y} r={r} fill="url(#mirror)" />
      <circle cx={x} cy={y} r={r} fill="url(#facets)" />
    </g>
  );
}

export default function Room() {
  const view = useRef<HTMLDivElement>(null);

  // Start in the middle, so there is something to see on both sides.
  useEffect(() => {
    const el = view.current;
    el?.scrollTo((el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 2);
  }, []);

  // Touch screens and arrow keys scroll by themselves; a mouse needs dragging.
  function drag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !(event.buttons & 1)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.scrollBy(-event.movementX, -event.movementY);
  }

  return (
    <div className="room">
      <div ref={view} className="room-view" tabIndex={0} aria-label="Look around the room" onPointerMove={drag}>
      <svg viewBox="0 0 735 490" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A party room with disco balls, a balcony, guests and a dessert table">
        <defs>
          <linearGradient id="walls" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7d78c8" />
            <stop offset="0.45" stopColor="#d58bc4" />
            <stop offset="1" stopColor="#7a2c8a" />
          </linearGradient>
          <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a2c5e" />
            <stop offset="1" stopColor="#1c0b18" />
          </linearGradient>
          <radialGradient id="aqua">
            <stop offset="0" stopColor="#d8ffff" />
            <stop offset="0.5" stopColor="#46c8d8" />
            <stop offset="1" stopColor="#2b3f8c" />
          </radialGradient>
          <radialGradient id="lamp">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="flare">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.4" stopColor="#f5d0ff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#f5d0ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="mirror" cx="0.35" cy="0.35">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.6" stopColor="#c9c6e8" />
            <stop offset="1" stopColor="#6c5f99" />
          </radialGradient>
          <pattern id="facets" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 0 H6 M0 0 V6" stroke="#4b3f7a" strokeOpacity="0.6" />
          </pattern>
        </defs>

        <rect width="735" height="490" fill="url(#walls)" />
        {/* Ceiling and the upstairs wall with its framed panels. */}
        <path d="M0 0 H735 L600 45 H130Z" fill="#c9a3d6" opacity="0.55" />
        {[262, 336, 468, 530].map((x) => <rect key={x} x={x} y="100" width="40" height="55" fill="none" stroke="#ffffff66" strokeWidth="2" />)}

        {/* Under the balcony: the aqua room, with its window grid. */}
        <rect x="186" y="205" width="410" height="180" fill="url(#aqua)" />
        {Array.from({ length: 40 }, (_, i) => (
          <rect key={i} x={298 + (i % 10) * 15} y={218 + Math.floor(i / 10) * 15} width="11" height="11" fill="#cffcff" opacity="0.5" />
        ))}
        <rect x="185" y="215" width="12" height="165" fill="#8b4a8f" />
        <rect x="495" y="260" width="32" height="68" fill="#ff7ad9" opacity="0.7" />

        {/* Left side: red doorway and teal wall with a dartboard. */}
        <rect x="0" y="195" width="180" height="180" fill="#3c8fa8" />
        <rect x="52" y="212" width="48" height="125" fill="#e0356a" />
        <circle cx="131" cy="264" r="14" fill="#14101c" />
        <circle cx="131" cy="264" r="8" fill="none" stroke="#e11d48" strokeWidth="3" />

        {/* The balcony. */}
        <rect x="185" y="178" width="410" height="28" fill="#d8a6d2" />
        <rect x="190" y="127" width="400" height="6" fill="#fbe8ff" />
        {Array.from({ length: 33 }, (_, i) => <rect key={i} x={194 + i * 12} y="131" width="4" height="48" rx="2" fill="#f3d9f5" />)}

        {/* Upper left balcony, seen at an angle, and the banner below it. */}
        <path d="M0 45 L186 130 V178 L0 130Z" fill="#46bfd0" opacity="0.5" />
        <path d="M0 45 L186 130" stroke="#e8fbff" strokeWidth="5" />
        {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${8 + i * 12} ${50 + i * 5.5} v${78 - i * 2.2}`} stroke="#dff6ff" strokeWidth="3" />)}
        <path d="M0 125 L186 175 V213 L0 190Z" fill="#c59ad4" />
        <path d="M40 130 L170 168 L168 214 L38 184Z" fill="#f1e6fb" />
        <g fill="#4a2a86" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="10.5">
          <text transform="translate(62 150) rotate(15)">TOO YOUNG TO DIE,</text>
          <text transform="translate(60 168) rotate(14)">TOO DRUNK TO LIVE</text>
        </g>
        {["translate(38 148) scale(0.24)", "translate(145 178) scale(0.22)"].map((place) => (
          <path key={place} transform={place} fill="#1a0b2e" d="M50 14 L54 8 L56 16 Q75 0 100 6 Q86 12 86 26 Q76 18 70 28 Q62 22 56 30 L50 36 L44 30 Q38 22 30 28 Q24 18 14 26 Q14 12 0 6 Q25 0 44 16 L46 8Z" />
        ))}

        {/* Right wall: tall pink window and glass cabinet. */}
        <path d="M594 0 L735 0 V390 L594 340Z" fill="#6d2a80" />
        <path d="M604 28 L628 2 V104 L604 122Z" fill="#ff5ad9" stroke="#ffd0f5" strokeWidth="3" />
        <path d="M690 232 L735 222 V395 L690 375Z" fill="#a8408f" />
        <path d="M696 240 L710 237 V330 L696 326Z M716 236 L731 232 V337 L716 332Z" fill="#35c7d9" opacity="0.55" />
        <rect x="655" y="300" width="18" height="85" fill="#ff2fb4" />

        {/* Balloons, chandeliers, disco balls and tinsel. */}
        {[[178, 80, 11], [176, 112, 9], [224, 83, 12], [230, 20, 9], [394, 10, 10], [521, 74, 9], [476, 76, 7], [455, 76, 6]].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="url(#mirror)" opacity="0.8" />
        ))}
        <Chandelier x={198} y={30} />
        <Chandelier x={486} y={18} />
        <Chandelier x={268} y={106} />
        <Chandelier x={468} y={100} />
        <DiscoBall x={359} y={90} r={24} />
        <DiscoBall x={391} y={84} r={18} />
        {Array.from({ length: 90 }, (_, i) => {
          const x = i < 55 ? 190 + i * 7.4 : (i - 55) * 1.2;
          const y = i < 55 ? 128 : 78 + (i - 55) * 0.7;
          return <path key={i} d={`M${x} ${y} q${spread(i, 5, 7) - 3} 20 0 ${28 + spread(i, 17, 45)}`} stroke={i % 3 ? "#f4d9ff" : "#ff6fd0"} strokeWidth="0.9" fill="none" opacity="0.75" />;
        })}
        {Array.from({ length: 36 }, (_, i) => (
          <circle key={i} className="bulb" style={{ animationDelay: `${-spread(i, 7, 20) / 10}s` }} cx={188 + i * 11.4} cy={181 + Math.sin(i / 1.6) * 4} r="1.8" fill="#ffe9a8" />
        ))}

        <rect y="372" width="735" height="118" fill="url(#floor)" />
        <path d="M0 400 H735 M0 435 H735 M0 470 H735" stroke="#00000055" />

        {/* Dessert table with a drink tower. */}
        <path d="M42 338 Q108 326 175 338 L172 398 Q108 410 45 398Z" fill="#e7b6e0" />
        <ellipse cx="108" cy="338" rx="67" ry="9" fill="#ffd9f3" />
        {[60, 76, 92, 108, 124, 140].map((x) => <path key={x} d={`M${x} 345 q-3 30 0 55`} stroke="#a7679f" fill="none" />)}
        <path d="M105 278 V335 M90 297 H120 M84 316 H126" stroke="#ffe6fb" strokeWidth="3" />
        <circle cx="105" cy="310" r="40" fill="url(#flare)" opacity="0.45" />
        {Array.from({ length: 16 }, (_, i) => <rect key={i} x={52 + i * 7.4} y={322 + (i % 3) * 3} width="5" height="12" fill={i % 2 ? "#ff4f8b" : "#8be9ff"} />)}

        {GUESTS.map(([x, y, tall, fill], i) => <Guest key={x} x={x} y={y} tall={tall} fill={fill} i={i} />)}
        {/* The one in the middle foreground, with a pink hem on the jacket. */}
        <Guest x={249} y={240} tall={230} fill="#0d0712" i={3} />
        <path d="M222 349 Q250 355 276 348 L275 363 Q250 369 223 363Z" fill="#ff4f9d" />

        {/* Sofas and the two people sitting. */}
        <g fill="#1a0a1c">
          <ellipse cx="520" cy="357" rx="17" ry="19" />
          <path d="M498 372 Q520 362 545 375 L552 420 H495Z" fill="#e9a6d2" />
          <path d="M501 345 Q522 328 541 350 L545 405 Q530 385 520 390 L500 405Z" />
          <ellipse cx="604" cy="350" rx="17" ry="18" />
          <path d="M570 380 Q605 352 655 385 L670 430 H572Z" />
        </g>
        <path d="M575 430 Q580 405 605 412 H690 Q700 385 722 398 Q735 405 725 440 L715 490 H578Z" fill="#8e1830" />
        <rect x="386" y="402" width="180" height="55" rx="9" fill="#ff3048" />
        <rect x="388" y="442" width="177" height="55" rx="6" fill="#c3143a" />
        <path d="M392 406 H560" stroke="#ff9aa8" strokeWidth="3" />

        {/* Spots thrown by the disco balls. */}
        {Array.from({ length: 150 }, (_, i) => (
          <circle key={i} className="bulb" style={{ animationDelay: `${-spread(i, 13, 30) / 10}s` }} cx={spread(i, 191, 735)} cy={spread(i, 113, 487)} r={0.8 + spread(i, 7, 3) * 0.5} fill="#fff" opacity="0.7" />
        ))}
      </svg>
      </div>
      <p className="room-hint">‹ Drag to look around ›</p>
      <div className="beams" aria-hidden />
      <div className="haze" aria-hidden />
    </div>
  );
}
