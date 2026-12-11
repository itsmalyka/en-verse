import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { GiftSong, useSong } from "./gift-song";
import "./jay-gp.css";

type Seat = { name: string; tag: string; blurb: string; special: string; price: string };
type Destination = {
  id: string;
  city: string;
  country: string;
  circuit: string;
  flag: string; // two-letter country code, matching a picture in /assets/flags
  date: string;
  blurb: string;
  fact: string;
  jay: string;
  pick: number;
  seats: Seat[];
};

// The other circuits share one shape of weekend, each with its own grandstand.
function race(
  id: string,
  city: string,
  country: string,
  circuit: string,
  flag: string,
  date: string,
  blurb: string,
  fact: string,
  grandstand: string,
): Destination {
  return {
    id,
    city,
    country,
    circuit,
    flag,
    date,
    blurb,
    fact,
    jay: "I haven't picked a favourite memory here yet. Shall we make one together?",
    pick: 0,
    seats: [
      { name: grandstand, tag: "For the race enthusiast", blurb: `A reserved seat with a proper view of the action in ${city}.`, special: "Cars at full commitment, right in front of you.", price: "$$" },
      { name: "General Admission", tag: "Closest to the speed", blurb: "Roam the open areas and find your own spot by the fence.", special: "The most freedom and the liveliest crowd.", price: "$" },
      { name: "Paddock Club", tag: "The luxurious one", blurb: "Hospitality above the pit lane with great food, lounges and cold drinks.", special: "Watch the teams work, then step out for the start.", price: "$$$" },
      { name: `${city} View`, tag: "The scenic one", blurb: "A relaxed spot where you can take in the circuit and its surroundings.", special: "Made for photos and an unhurried afternoon.", price: "$$" },
    ],
  };
}

// The 2027 season. Jay has been to the first two, so they lead the grid; the rest follow in calendar order.
const DESTINATIONS: Destination[] = [
  {
    id: "singapore",
    city: "Singapore",
    country: "Singapore",
    circuit: "Marina Bay Street Circuit",
    flag: "sg",
    date: "8–10 Oct",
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
    flag: "es",
    date: "10–12 Sep",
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
  race("bahrain", "Sakhir", "Bahrain", "Bahrain International Circuit", "bh", "12–14 Mar", "A desert track under floodlights, where the season begins.", "In 2004 it hosted the first Formula 1 race in the Middle East.", "Turn One Grandstand"),
  race("jeddah", "Jeddah", "Saudi Arabia", "Jeddah Corniche Circuit", "sa", "19–21 Mar", "A flat-out night street circuit right beside the Red Sea.", "It is one of the fastest street circuits in Formula 1.", "Corniche Grandstand"),
  race("melbourne", "Melbourne", "Australia", "Albert Park Circuit", "au", "2–4 Apr", "A park circuit around a lake, with a relaxed festival feel.", "Albert Park first hosted the Australian Grand Prix in 1996.", "Lakeside Grandstand"),
  race("suzuka", "Suzuka", "Japan", "Suzuka International Racing Course", "jp", "9–11 Apr", "Fast, flowing corners that drivers love, with some of the sweetest fans anywhere.", "It is famous for its figure-of-eight layout, crossing over itself.", "Esses Grandstand"),
  race("shanghai", "Shanghai", "China", "Shanghai International Circuit", "cn", "16–18 Apr", "A huge, sweeping track with one very long back straight.", "Its layout was inspired by the Chinese character shang (上).", "Main Straight Grandstand"),
  race("miami", "Miami", "USA", "Miami International Autodrome", "us", "30 Apr–2 May", "Sunshine, palm trees and a party that never really stops.", "The track is built around Hard Rock Stadium.", "Marina Grandstand"),
  race("montreal", "Montreal", "Canada", "Circuit Gilles-Villeneuve", "ca", "21–23 May", "Island racing with heavy braking and walls very close by.", "Its final chicane has the nickname the Wall of Champions.", "Hairpin Grandstand"),
  race("monaco", "Monaco", "Monaco", "Circuit de Monaco", "mc", "4–6 Jun", "Yachts, hairpins and the most glamorous streets in racing.", "Monaco was part of the very first world championship season in 1950.", "Harbour Grandstand"),
  race("portimao", "Portimão", "Portugal", "Algarve International Circuit", "pt", "18–20 Jun", "A rollercoaster of hills and blind crests in the Algarve sunshine.", "It returns to the calendar after hosting Formula 1 in 2020 and 2021.", "Hilltop Grandstand"),
  race("silverstone", "Silverstone", "Great Britain", "Silverstone Circuit", "gb", "2–4 Jul", "A classic, fast and loud, with a huge crowd that sings all weekend.", "It hosted the first ever world championship race, in 1950.", "Becketts Grandstand"),
  race("spielberg", "Spielberg", "Austria", "Red Bull Ring", "at", "9–11 Jul", "A short, punchy lap tucked into green Austrian hills.", "It has one of the quickest lap times of the whole season.", "Hillside Grandstand"),
  race("spa", "Spa", "Belgium", "Circuit de Spa-Francorchamps", "be", "23–25 Jul", "A long forest circuit where it can rain on one side and shine on the other.", "Eau Rouge and Raidillon are among the most famous corners in racing.", "Eau Rouge Grandstand"),
  race("budapest", "Budapest", "Hungary", "Hungaroring", "hu", "30 Jul–1 Aug", "A twisty summer favourite just outside a beautiful city.", "It first hosted Formula 1 in 1986.", "Valley Grandstand"),
  race("monza", "Monza", "Italy", "Autodromo Nazionale Monza", "it", "3–5 Sep", "Pure speed in a royal park, with a sea of red in the stands.", "It is known as the Temple of Speed.", "Parabolica Grandstand"),
  race("baku", "Baku", "Azerbaijan", "Baku City Circuit", "az", "24–26 Sep", "Old city walls, tight turns and an enormous seafront straight.", "One section squeezes narrowly past the walls of the old city.", "Old City Grandstand"),
  race("istanbul", "Istanbul", "Turkey", "Istanbul Park", "tr", "1–3 Oct", "A rolling circuit making its return, in a city on two continents.", "Its Turn 8 is a long, fast corner with several apexes.", "Turn Eight Grandstand"),
  race("austin", "Austin", "USA", "Circuit of the Americas", "us", "22–24 Oct", "Live music, barbecue and a big climb into the first corner.", "It was purpose-built for Formula 1 and opened in 2012.", "Turn One Hill Grandstand"),
  race("mexico", "Mexico City", "Mexico", "Autódromo Hermanos Rodríguez", "mx", "29–31 Oct", "A stadium full of colour, noise and the best atmosphere going.", "It sits more than 2,200 metres above sea level.", "Foro Sol Grandstand"),
  race("saopaulo", "São Paulo", "Brazil", "Interlagos", "br", "5–7 Nov", "Passionate crowds, sudden rain and endless drama.", "The lap runs anticlockwise.", "Senna S Grandstand"),
  race("vegas", "Las Vegas", "USA", "Las Vegas Strip Circuit", "us", "18–20 Nov", "Neon lights and top speeds under the night sky.", "The lap runs along the famous Strip.", "Strip Grandstand"),
  race("lusail", "Lusail", "Qatar", "Lusail International Circuit", "qa", "3–5 Dec", "Smooth, fast corners racing under the lights.", "It opened in 2004 as a motorcycle racing venue.", "Main Grandstand"),
  race("abudhabi", "Abu Dhabi", "UAE", "Yas Marina Circuit", "ae", "10–12 Dec", "The season finale by the water, with fireworks at the end.", "The race starts in daylight and finishes after dark.", "Marina Grandstand"),
];

const STEPS = 7;
const GUEST = "MERCY";

// Jay's own photos, in /assets/jayredbull.
const JAY_PHOTOS = [
  { file: "download - 2026-12-10T185220.160.jpeg", alt: "Jay on stage in a Red Bull team jacket and race cap" },
  { file: "♡ (7).jpeg", alt: "Jay with Max Verstappen, both in Red Bull kit" },
  { file: "ENHYPEN _ JAY _ ctto.jpeg", alt: "Jay from behind in an Oracle Red Bull Racing shirt" },
];

// The teams we have driver pictures for, in /assets/drivers.
type Team = {
  id: string;
  name: string;
  motto: string;
  jay: string;
  colors: [string, string, string]; // dark, main, accent
  drivers: { file: string; name: string }[];
};

const TEAMS: Team[] = [
  { id: "redbull", name: "Red Bull Racing", motto: "Full send, every lap.", jay: "Correct answer. Jay is thrilled.", colors: ["#0a1240", "#1e3a8a", "#ffcc00"], drivers: [{ file: "max", name: "Max Verstappen" }, { file: "isaac", name: "Isack Hadjar" }] },
  { id: "ferrari", name: "Ferrari", motto: "Forza, with your whole heart.", jay: "Bold. Jay will still share his snacks with you.", colors: ["#5c0009", "#dc0000", "#ffe500"], drivers: [{ file: "charles", name: "Charles Leclerc" }, { file: "lewis", name: "Lewis Hamilton" }] },
  { id: "mclaren", name: "McLaren", motto: "Papaya all the way.", jay: "Jay respects it. Quietly.", colors: ["#7a2f00", "#ff8000", "#47c7fc"], drivers: [{ file: "lando", name: "Lando Norris" }, { file: "oscar", name: "Oscar Piastri" }] },
  { id: "mercedes", name: "Mercedes", motto: "Silver arrows, cool heads.", jay: "Classy choice. Jay is taking notes.", colors: ["#050808", "#0f5f58", "#27f4d2"], drivers: [{ file: "george", name: "George Russell" }, { file: "kimi", name: "Kimi Antonelli" }] },
  { id: "williams", name: "Williams", motto: "The comeback story.", jay: "A true romantic. Jay approves.", colors: ["#001a4d", "#005aff", "#ffffff"], drivers: [{ file: "albon", name: "Alex Albon" }, { file: "carlos", name: "Carlos Sainz" }] },
];

export default function JayGift({ onClose }: { onClose: () => void }) {
  const song = useSong(
    `/assets/audios/${encodeURIComponent("ENHYPEN - 'Go Big or Go Home' (모 아니면 도) Lyrics [Color Coded_Han_Rom_Eng] - Zaty Farhani.mp3")}`,
  );
  const [step, setStep] = useState(0);
  const [destId, setDestId] = useState<string | null>(null);
  const [seatName, setSeatName] = useState<string | null>(null);
  const [cheer, setCheer] = useState("Red Bull Racing");

  const dest = DESTINATIONS.find((d) => d.id === destId) ?? null;
  const seat = dest?.seats.find((s) => s.name === seatName) ?? null;

  return (
    <div className="gp" data-step={step}>
      <div className="gp-checks" aria-hidden />
      <GiftSong song={song} className="gp-sound" />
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
      {step === 3 && <Cheer onNext={() => setStep(4)} />}
      {step === 4 && (
        <Teams
          onPick={(name) => {
            setCheer(name);
            setStep(5);
          }}
        />
      )}
      {step === 5 && dest && (
        <Seats
          dest={dest}
          onBack={() => setStep(1)}
          onPick={(name) => {
            setSeatName(name);
            setStep(6);
          }}
        />
      )}
      {step === 6 && dest && seat && <Passes dest={dest} seat={seat} cheer={cheer} onClose={onClose} />}

      {step < 6 && (
        <button type="button" className="gp-exit" onClick={onClose}>
          Back to the table
        </button>
      )}
    </div>
  );
}

// A picture rather than a flag emoji, which Windows shows as two letters.
function Flag({ code }: { code: string }) {
  return <Image className="gp-flag" src={`/assets/flags/${code}.png`} alt="" width={160} height={107} unoptimized />;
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
                <Flag code={d.flag} />
                <span>
                  <strong>{d.city}</strong>
                  <small>{d.circuit} · {d.date} 2027</small>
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
          <Flag code={dest.flag} />
          <i />
        </div>
        <div className="gp-stamp" aria-hidden>Confirmed</div>
      </div>
      <button type="button" className="gp-btn" onClick={onDone}>
        Next
      </button>
    </section>
  );
}

// ---------- 03: Who are we cheering for? ----------

function Cheer({ onNext }: { onNext: () => void }) {
  return (
    <section className="gp-screen gp-cheer">
      <p className="gp-kicker">Who are we cheering for this weekend?</p>
      <h3 className="gp-title is-small">Jay has already made his choice.</h3>
      <p className="gp-obviously">Obviously, it&apos;s Max Verstappen.</p>
      <div className="gp-shots">
        {JAY_PHOTOS.map((photo, i) => (
          <figure key={photo.file} style={{ animationDelay: `${0.3 + i * 0.35}s` }}>
            <Image src={`/assets/jayredbull/${encodeURIComponent(photo.file)}`} alt={photo.alt} width={512} height={640} unoptimized />
          </figure>
        ))}
      </div>
      <button type="button" className="gp-btn" onClick={onNext}>
        And who&apos;s yours?
      </button>
    </section>
  );
}

// ---------- 04: Pick your team ----------

function Teams({ onPick }: { onPick: (cheer: string) => void }) {
  // A whole team, or one of its drivers.
  const [chosen, setChosen] = useState<{ team: string; driver: string | null } | null>(null);
  const team = TEAMS.find((t) => t.id === chosen?.team);
  const driver = team?.drivers.find((d) => d.file === chosen?.driver);

  return (
    <section className="gp-screen">
      <p className="gp-kicker">Pick your team or driver</p>
      <h3 className="gp-title is-small">Who gets your cheers?</h3>
      <ul className="gp-teams">
        {TEAMS.map((t, i) => (
          <li key={t.id} style={{ animationDelay: `${i * 0.1}s` }}>
            <div
              className={chosen?.team === t.id ? "gp-team is-chosen" : "gp-team"}
              style={{ "--dark": t.colors[0], "--main": t.colors[1], "--accent": t.colors[2] } as CSSProperties}
            >
              <button
                type="button"
                className="gp-team-head"
                aria-pressed={chosen?.team === t.id && !chosen.driver}
                onClick={() => setChosen({ team: t.id, driver: null })}
              >
                <strong>{t.name}</strong>
                <em>{t.motto}</em>
                {t.id === "redbull" && <span className="gp-team-badge">Jay&apos;s team</span>}
              </button>
              <div className="gp-drivers">
                {t.drivers.map((d) => (
                  <button
                    key={d.file}
                    type="button"
                    className={chosen?.driver === d.file ? "gp-driver is-picked" : "gp-driver"}
                    aria-pressed={chosen?.driver === d.file}
                    onClick={() => setChosen({ team: t.id, driver: d.file })}
                  >
                    <Image src={`/assets/drivers/${d.file}.webp`} alt="" width={629} height={550} sizes="140px" loading="eager" />
                    <small>{d.name}</small>
                  </button>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {team && (
        <div className="gp-team-confirm" aria-live="polite">
          <p>{driver ? (driver.file === "max" ? "Obviously. Jay is thrilled." : `${driver.name} it is. ${team.jay}`) : team.jay}</p>
          <button type="button" className="gp-btn" onClick={() => onPick(driver?.name ?? team.name)}>
            {driver ? `Cheer for ${driver.name.split(" ")[0]}` : `Go team ${team.name.replace(" Racing", "")}`} →
          </button>
        </div>
      )}
    </section>
  );
}

// ---------- 05: Pick your race-day seats ----------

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
            <text x="210" y="276" textAnchor="end" fontSize="11" fill="#c9c4d2" fontFamily="Arial, sans-serif" fontWeight="700" opacity="0.9">{dest.city.toUpperCase()}</text>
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

function Passes({ dest, seat, cheer, onClose }: { dest: Destination; seat: Seat; cheer: string; onClose: () => void }) {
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
          {GUEST.slice(1).toLowerCase()}. He can&apos;t wait to be there with you when the lights go out, cheering for {cheer}.
        </p>
        <small>{dest.circuit} · {dest.city}, {dest.country} · 2027</small>
      </article>
      <button type="button" className="gp-btn is-ghost" autoFocus onClick={onClose}>
        Back to the table
      </button>
    </section>
  );
}
