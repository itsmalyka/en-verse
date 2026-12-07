import { useEffect, useState } from "react";
import "./jay-gp.css";

type Seat = { name: string; tag: string; blurb: string; special: string; price: string };
type Destination = {
  id: string;
  city: string;
  country: string;
  circuit: string;
  flag: string;
  blurb: string;
  fact: string;
  jay: string;
  pick: number;
  seats: Seat[];
};

// Jay has been to both of these, so they are the first two on the grid.
const DESTINATIONS: Destination[] = [
  {
    id: "singapore",
    city: "Singapore",
    country: "Singapore",
    circuit: "Marina Bay Street Circuit",
    flag: "🇸🇬",
    blurb: "Cars screaming past glittering skyscrapers, under floodlights, in the warm night air.",
    fact: "In 2008 this became the first night race in Formula 1 history.",
    jay: "I love the Singapore paddock from when I was there. Come see it with me?",
    pick: 2,
    seats: [
      { name: "Marina Bay Grandstand", tag: "For the race enthusiast", blurb: "A seat above the bay with the cars flying by beneath the lights.", special: "Overtakes, skyline and the roar all in one view.", price: "$$" },
      { name: "Trackside Walkabout", tag: "Closest to the speed", blurb: "Stand near the barriers and feel the engines in your chest.", special: "You can wander the circuit and pick your own spot.", price: "$" },
      { name: "Paddock Club", tag: "The luxurious one", blurb: "Hospitality above the pit lane with great food, lounges and cold drinks.", special: "Watch the teams work, then step out for the start.", price: "$$$" },
      { name: "Marina Bay View", tag: "The cityscape one", blurb: "A view of the circuit with the whole glowing Marina Bay behind it.", special: "The most photogenic seat of the whole weekend.", price: "$$" },
    ],
  },
  {
    id: "madrid",
    city: "Madrid",
    country: "Spain",
    circuit: "Madring",
    flag: "🇪🇸",
    blurb: "Spain's newest street-style circuit, wrapped around the city with a steeply banked corner.",
    fact: "Madrid joined the calendar in 2026 and is the new home of the Spanish Grand Prix.",
    jay: "I was actually there on race day, so I know it's something special.",
    pick: 0,
    seats: [
      { name: "Banked Corner Grandstand", tag: "For the race enthusiast", blurb: "Watch the cars lean into the big banked corner right in front of you.", special: "The most dramatic corner on the circuit.", price: "$$" },
      { name: "Trackside Experience", tag: "Closest to the speed", blurb: "Get close to the fence and hear every gear change.", special: "Race-day atmosphere with fans all around you.", price: "$" },
      { name: "Paddock Club", tag: "The luxurious one", blurb: "Premium hospitality with great food, lounges and exclusive views.", special: "Comfort, shade and the best seat in the house.", price: "$$$" },
      { name: "Madrid City View", tag: "The cityscape one", blurb: "A relaxed spot where the circuit meets the city, plus tapas close by.", special: "A race day that feels like a holiday.", price: "$$" },
    ],
  },
];

const STEPS = 5;
const GUEST = "MERCY";

export default function JayGift({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [destId, setDestId] = useState<string | null>(null);
  const [seatName, setSeatName] = useState<string | null>(null);

  const dest = DESTINATIONS.find((d) => d.id === destId) ?? null;
  const seat = dest?.seats.find((s) => s.name === seatName) ?? null;

  return (
    <div className="gp" data-step={step}>
      <div className="gp-checks" aria-hidden />
      <p className="gp-count" aria-hidden>
        {String(step + 1).padStart(2, "0")} / {String(STEPS).padStart(2, "0")}
      </p>

      {step === 0 && <Welcome onEnter={() => setStep(1)} />}
      {step === 1 && (
        <Choose
          onPick={(id) => {
            setDestId(id);
            setSeatName(null);
            setStep(2);
          }}
        />
      )}
      {step === 2 && dest && <TicketReveal dest={dest} onDone={() => setStep(3)} />}
      {step === 3 && dest && (
        <Seats
          dest={dest}
          onBack={() => setStep(1)}
          onPick={(name) => {
            setSeatName(name);
            setStep(4);
          }}
        />
      )}
      {step === 4 && dest && seat && <Passes dest={dest} seat={seat} onClose={onClose} />}

      {step < 4 && (
        <button type="button" className="gp-exit" onClick={onClose}>
          Back to the table
        </button>
      )}
    </div>
  );
}

// ---------- 01: Welcome to the paddock ----------

function Lights({ out }: { out: boolean }) {
  return (
    <div className={`gp-lights ${out ? "is-out" : ""}`} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} style={{ animationDelay: `${0.5 + i * 0.55}s` }}>
          <i />
          <i />
        </span>
      ))}
    </div>
  );
}

function Welcome({ onEnter }: { onEnter: () => void }) {
  const [out, setOut] = useState(false);

  useEffect(() => {
    if (!out) return;
    const timer = setTimeout(onEnter, 900);
    return () => clearTimeout(timer);
  }, [out, onEnter]);

  return (
    <section className="gp-screen gp-welcome">
      <p className="gp-kicker">Jay&apos;s Grand Prix Getaway</p>
      <Lights out={out} />
      <h3 className="gp-title">Lights out &amp; away</h3>
      <p className="gp-sub">
        Your dream race weekend awaits, {GUEST[0]}
        {GUEST.slice(1).toLowerCase()}.
      </p>
      <p className="gp-small">Jay has a race weekend planned for you. Ready?</p>
      <button type="button" className="gp-btn" disabled={out} onClick={() => setOut(true)}>
        Enter the paddock
      </button>
    </section>
  );
}

// ---------- 02: Choose your Grand Prix ----------

function Choose({ onPick }: { onPick: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section className="gp-screen">
      <p className="gp-kicker">Choose your Grand Prix</p>
      <h3 className="gp-title is-small">Where are we racing?</h3>
      <ul className="gp-cards">
        {DESTINATIONS.map((d) => {
          const isOpen = open === d.id;
          return (
            <li key={d.id} className={isOpen ? "is-open" : ""}>
              <button type="button" className="gp-card-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : d.id)}>
                <span className="gp-flag" aria-hidden>{d.flag}</span>
                <span>
                  <strong>{d.city}</strong>
                  <small>{d.circuit}</small>
                </span>
                <span className="gp-chev" aria-hidden>{isOpen ? "–" : "+"}</span>
              </button>
              {isOpen && (
                <div className="gp-card-body">
                  <p className="gp-place">{d.city}, {d.country}</p>
                  <p>{d.blurb}</p>
                  <p className="gp-fact"><b>Fun fact:</b> {d.fact}</p>
                  <p className="gp-jay">“{d.jay}” <span>Jay</span></p>
                  <button type="button" className="gp-btn" onClick={() => onPick(d.id)}>
                    This is my Grand Prix
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- The ticket that prints ----------

function TicketReveal({ dest, onDone }: { dest: Destination; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 4200);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <section className="gp-screen">
      <p className="gp-kicker">Locked in</p>
      <div className="gp-ticket">
        <div className="gp-ticket-main">
          <small>Grand Prix Ticket</small>
          <h4>{dest.city.toUpperCase()} 2027</h4>
          <p>{dest.circuit}</p>
          <dl>
            <div><dt>Paddock access</dt><dd>Yes</dd></div>
            <div><dt>Guest</dt><dd>{GUEST}</dd></div>
          </dl>
        </div>
        <div className="gp-ticket-stub" aria-hidden>
          <span>{dest.flag}</span>
          <i />
        </div>
        <div className="gp-stamp" aria-hidden>Confirmed</div>
      </div>
      <button type="button" className="gp-btn is-ghost" onClick={onDone}>
        Pick my seats
      </button>
    </section>
  );
}

// ---------- 03: Pick your race-day seats ----------

function Seats({ dest, onPick, onBack }: { dest: Destination; onPick: (name: string) => void; onBack: () => void }) {
  return (
    <section className="gp-screen">
      <p className="gp-kicker">Pick your race-day seats</p>
      <h3 className="gp-title is-small">{dest.city}: how do you want to watch?</h3>
      <p className="gp-reco">
        <b>Jay&apos;s recommendation:</b> {dest.seats[dest.pick].name}. Playful, and not at all a quote.
      </p>
      <ul className="gp-seats">
        {dest.seats.map((s, i) => (
          <li key={s.name} className={i === dest.pick ? "is-pick" : ""}>
            <span className="gp-num">0{i + 1}</span>
            <div>
              <strong>{s.name}</strong>
              <em>{s.tag}</em>
              <p>{s.blurb}</p>
              <p className="gp-special">★ {s.special}</p>
            </div>
            <div className="gp-seat-side">
              <span className="gp-price">{s.price}</span>
              <button type="button" className="gp-btn is-mini" onClick={() => onPick(s.name)}>
                Select
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="gp-link" onClick={onBack}>
        ← Change my Grand Prix
      </button>
    </section>
  );
}

// ---------- The two passes ----------

function Pass({ name, dest, index }: { name: string; dest: Destination; index: number }) {
  const id = `p${index}`;
  return (
    <div className="gp-pass" style={{ animationDelay: `${index * 0.35}s` }}>
      <div className="gp-lanyard" aria-hidden>
        <span>{dest.city.toUpperCase()} · GRAND PRIX · 2027 · {dest.city.toUpperCase()} · GRAND PRIX · 2027</span>
        <b />
      </div>
      <div className="gp-swing" style={{ animationDelay: `${-index * 1.1}s` }}>
        <svg viewBox="0 0 220 300" role="img" aria-label={`VIP guest pass for ${name}`}>
          <defs>
            <clipPath id={`${id}-card`}><rect width="220" height="300" rx="12" /></clipPath>
            <pattern id={`${id}-lines`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
              <rect width="6" height="3" fill="#150510" />
            </pattern>
            <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.45" />
              <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g clipPath={`url(#${id}-card)`}>
            <rect width="220" height="300" fill="#ff1f8e" />
            {/* Striped corners, like the pass. */}
            <path d="M0 0 H220 V22 L0 64Z" fill={`url(#${id}-lines)`} />
            <path d="M220 300 H0 V278 L220 236Z" fill={`url(#${id}-lines)`} />
            {/* Black bands behind the lettering. */}
            <path d="M0 78 L150 62 L128 110 L0 124Z" fill="#17101a" />
            <path d="M92 236 L220 216 V270 L70 288Z" fill="#17101a" />
            <path d="M0 126 L220 90 V94 L0 130Z" fill="#ff5fb0" opacity="0.7" />
            <text x="40" y="104" fontSize="17" fontWeight="900" fontStyle="italic" fill="#3d3a47" fontFamily="Arial Black, Arial, sans-serif" letterSpacing="1">F1 <tspan fontSize="10">2027</tspan></text>
            <text x="166" y="50" fontSize="30" fontWeight="900" fill="#26202c" fontFamily="Arial Black, Arial, sans-serif" transform="rotate(-8 166 50)" opacity="0.8">2027</text>
            <text x="14" y="200" fontSize="108" fontWeight="900" fontStyle="italic" fill="#150c17" fontFamily="Arial Black, Impact, sans-serif" textLength="196" lengthAdjust="spacingAndGlyphs" transform="skewX(-8) translate(26 0)">VIP</text>
            <text x="64" y="238" fontSize="44" fill="#150c17" fontFamily="'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', cursive" fontStyle="italic" transform="rotate(-6 64 238)">Guest</text>
            <text x="110" y="262" fontSize="12" fontWeight="800" letterSpacing="3" fill="#ffd1ea" fontFamily="Arial, sans-serif">{name}</text>
            <text x="150" y="276" fontSize="11" fill="#c9c4d2" fontFamily="Arial, sans-serif" fontWeight="700" opacity="0.9">{dest.city.toUpperCase()}</text>
            <text x="156" y="236" fontSize="30" fontWeight="900" fontStyle="italic" fill="#c5c2cc" fontFamily="Arial Black, Arial, sans-serif" opacity="0.9">F1</text>
            <rect className="gp-shine" x="-140" y="-20" width="120" height="340" fill={`url(#${id}-shine)`} transform="skewX(-20)" />
          </g>
          <rect x="0.5" y="0.5" width="219" height="299" rx="12" fill="none" stroke="#ffffff55" />
          <rect x="94" y="9" width="32" height="8" rx="4" fill="#0b0610" opacity="0.65" />
        </svg>
      </div>
    </div>
  );
}

function Passes({ dest, seat, onClose }: { dest: Destination; seat: Seat; onClose: () => void }) {
  return (
    <section className="gp-screen gp-final">
      <p className="gp-kicker">Paddock access granted</p>
      <div className="gp-passes">
        <Pass name={GUEST} dest={dest} index={0} />
        <Pass name="JAY" dest={dest} index={1} />
      </div>
      <article className="gp-note">
        <strong>Jay got you a Grand Prix getaway, with him.</strong>
        <p>
          Two passes, one race weekend in {dest.city}, and {seat.name.toLowerCase()} seats next to him. Happy birthday, {GUEST[0]}
          {GUEST.slice(1).toLowerCase()}. He can&apos;t wait to be there with you when the lights go out.
        </p>
        <small>{dest.circuit} · {dest.city}, {dest.country} · 2027</small>
      </article>
      <button type="button" className="gp-btn is-ghost" autoFocus onClick={onClose}>
        Back to the table
      </button>
    </section>
  );
}
