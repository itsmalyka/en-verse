export type Hair = "brown" | "blonde" | "oreo" | "pink" | "red";

type Tones = { base: string; dark: string; light: string };

const BLACK: Tones = { base: "#2a2433", dark: "#17121f", light: "#5b5170" };
const ASH: Tones = { base: "#cdbfa6", dark: "#9c8d74", light: "#f1e8d4" };

// Three tones each. Oreo is black with ash-blonde streaks, brightest round her face.
export const HAIR: Record<Hair, { name: string; main: Tones; streak?: Tones }> = {
  brown: { name: "Dark brown", main: { base: "#4a2a1f", dark: "#2c1712", light: "#8a5740" } },
  blonde: { name: "Blonde", main: { base: "#eec35e", dark: "#b98532", light: "#fff0b0" } },
  oreo: { name: "Oreo", main: BLACK, streak: ASH },
  pink: { name: "Pink", main: { base: "#ff7eb6", dark: "#c64587", light: "#ffc4df" } },
  red: { name: "Cherry red", main: { base: "#c41f38", dark: "#7d0d24", light: "#ff6a72" } },
};

// The sprite is built on a small grid of square pixels.
const W = 40;
const H = 72;

const SKIN = "#ffd9c2";
const SKIN_DARK = "#eeb098";
const LINE = "#1b0f1e";
const SHIRT = "#b7d3f7";
const STRIPE = "#8fb2e6";
const SHIRT_DARK = "#6d8fc6";
const PANTS = "#f6f3ec";
const PANTS_DARK = "#cdc6b8";

export type Outfit = "classic" | "edgy";
export type Headset = "black" | "cat" | "angel";
export type Bag = "sling" | "backpack" | "purse";

// The colours of the outfit from Ni-ki's board.
const LEATHER = "#34333c";
const LEATHER_SHINE = "#6a6876";
const BLACK_TOP = "#141218";
const SILVER = "#e4e6ee";
const DENIM = "#6d7885";
const DENIM_DARK = "#48515d";
const DENIM_LIGHT = "#94a0ad";

/** A row of pixels, from `from` to `to` inclusive. */
type Span = [row: number, from: number, to: number];

function sprite(hair: Hair, outfit: Outfit, headset?: Headset, bag?: Bag) {
  const grid: (string | null)[][] = Array.from({ length: H }, () => Array<string | null>(W).fill(null));
  const dot = (x: number, y: number, colour: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = colour;
  };
  const box = (x: number, y: number, w: number, h: number, colour: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(i, j, colour);
  };
  const spans = (list: Span[], colour: string) => list.forEach(([y, from, to]) => box(from, y, to - from + 1, 1, colour));
  const lock = (x: number, y: number, tone: keyof Tones) => dot(x, y, HAIR[hair].main[tone]);
  const locks = (list: Span[], tone: keyof Tones) =>
    list.forEach(([y, from, to]) => {
      for (let x = from; x <= to; x++) lock(x, y, tone);
    });

  const SIDES = [14, 22]; // where each eye starts

  // The long hair behind her, tapering at the ends.
  locks([[3, 17, 22], [4, 15, 24], [5, 13, 26], [6, 12, 27], [7, 12, 27], [8, 12, 27]], "base");
  for (let y = 9; y <= 30; y++) locks([[y, 11, 28]], "base");
  locks([[31, 12, 15], [31, 24, 27], [32, 13, 14], [32, 25, 26]], "base");
  for (let y = 22; y <= 30; y++) locks([[y, 14, 16], [y, 23, 25]], "dark");

  // Slung off one shoulder, so most of it sits behind that arm.
  if (bag === "backpack") {
    spans([[27, 28, 32], [28, 27, 33]], "#9a9ca6");
    box(26, 29, 9, 15, "#9a9ca6");
    spans([[44, 27, 33]], "#6b6d77");
    box(34, 30, 1, 13, "#6b6d77");
    box(29, 36, 5, 6, "#82848e");
    box(29, 36, 5, 1, "#c4c6ce");
    dot(31, 37, SILVER);
  }

  // Two long legs from the hips down. `spread` widens them towards the floor.
  const legs = (cloth: string, shade: string, spread: number) => {
    for (let y = 40; y <= 67; y++) {
      const flare = Math.floor((y - 40) / spread);
      const left = 15 - flare;
      const right = 24 + flare;
      if (y < 48) box(left, y, right - left + 1, 1, cloth);
      else {
        box(left, y, 19 - left, 1, cloth);
        box(21, y, right - 20, 1, cloth);
      }
      dot(left, y, shade);
      dot(right, y, shade);
    }
    box(19, 44, 2, 4, shade);
  };

  if (outfit === "classic") {
    // Wide white trousers with a crease down each leg.
    legs(PANTS, PANTS_DARK, 10);
    box(16, 46, 1, 21, PANTS_DARK);
    box(23, 46, 1, 21, PANTS_DARK);

    // White sneakers.
    for (const x of [12, 21]) {
      box(x, 68, 7, 2, "#ffffff");
      box(x, 70, 7, 1, PANTS_DARK);
    }

    // The striped shirt: square shoulders, drawn in at the waist.
    spans([[26, 14, 25], [27, 13, 26], [28, 13, 26], [29, 13, 26]], SHIRT);
    for (let y = 30; y <= 38; y++) spans([[y, y < 34 ? 14 : 15, y < 34 ? 25 : 24]], SHIRT);
    for (const x of [16, 18, 21, 23]) box(x, 29, 1, 10, STRIPE);
    for (const x of [11, 27]) {
      box(x, 28, 2, 14, SHIRT);
      box(x === 11 ? 12 : 27, 30, 1, 12, STRIPE);
      box(x, 42, 2, 1, "#ffffff");
      box(x, 43, 2, 3, SKIN);
    }
    dot(13, 30, SHIRT_DARK);
    dot(26, 30, SHIRT_DARK);

    // A belt.
    box(15, 39, 10, 1, "#7a5238");
    box(19, 39, 2, 1, "#f2c14e");
  } else {
    // Washed cargo jeans with side pockets.
    legs(DENIM, DENIM_DARK, 8);
    box(16, 43, 1, 24, DENIM_LIGHT);
    box(23, 43, 1, 24, DENIM_LIGHT);
    for (const x of [12, 24]) {
      box(x, 53, 4, 5, DENIM_DARK);
      box(x, 53, 4, 1, DENIM_LIGHT);
    }

    // Chunky cream sneakers.
    for (const x of [11, 21]) {
      box(x, 67, 8, 3, "#efe8da");
      box(x, 70, 8, 1, "#a99f8c");
    }

    // A fitted black lace halter top, with a little midriff showing.
    box(15, 26, 10, 5, SKIN);
    spans([[26, 17, 17], [27, 17, 17], [28, 16, 18], [29, 16, 18], [26, 22, 22], [27, 22, 22], [28, 21, 23], [29, 21, 23]], BLACK_TOP);
    for (let y = 30; y <= 37; y++) spans([[y, y < 34 ? 15 : 16, y < 34 ? 24 : 23]], BLACK_TOP);
    for (const x of [16, 18, 21, 23]) dot(x, 29, "#5d5866");
    box(16, 38, 8, 1, SKIN);

    // A cropped leather jacket, worn open, with a ribbed hem and cuffs.
    spans([[26, 13, 15], [26, 24, 26], [27, 12, 15], [27, 24, 27]], LEATHER);
    for (const x of [10, 27]) {
      box(x, 28, 3, 14, LEATHER);
      box(x + 1, 29, 1, 11, LEATHER_SHINE);
      box(x, 42, 3, 1, BLACK_TOP);
      box(x === 10 ? 11 : 27, 43, 2, 3, SKIN);
    }
    box(13, 28, 2, 8, LEATHER);
    box(25, 28, 2, 8, LEATHER);
    box(13, 35, 2, 1, BLACK_TOP);
    box(25, 35, 2, 1, BLACK_TOP);
    spans([[26, 14, 15], [27, 14, 15], [28, 15, 15], [26, 24, 25], [27, 24, 25], [28, 24, 24]], LEATHER_SHINE);

    // Studded belt, silver buckle and a chain at the hip.
    box(15, 39, 10, 2, BLACK_TOP);
    for (let x = 16; x <= 23; x += 2) dot(x, 39, SILVER);
    box(18, 39, 4, 2, SILVER);
    box(19, 40, 2, 1, DENIM_DARK);
    for (const [x, y] of [[16, 41], [16, 42], [16, 43], [15, 44], [14, 44], [13, 43], [13, 42]]) dot(x, y, SILVER);
    dot(15, 45, SILVER);
  }

  // Neck.
  box(18, 22, 4, outfit === "classic" ? 7 : 5, SKIN);
  box(18, 23, 4, 1, SKIN_DARK);
  if (outfit === "classic") {
    // An open collar and buttons.
    spans([[26, 16, 17], [27, 16, 18], [28, 17, 18], [29, 18, 18], [26, 22, 23], [27, 21, 23], [28, 21, 22], [29, 21, 21]], "#ffffff");
    for (const y of [32, 35]) dot(20, y, "#ffffff");
  }

  // The face, narrowing to the chin.
  spans([[9, 16, 23], [10, 15, 24], [20, 15, 24], [21, 17, 22]], SKIN);
  box(14, 11, 12, 9, SKIN);

  // Big hazel-green eyes with a white glint.
  for (const x of SIDES) {
    box(x, 13, 4, 1, LINE);
    box(x, 14, 4, 3, "#4d5a24");
    box(x + 1, 14, 2, 2, "#1d2010");
    box(x, 16, 4, 1, "#a9b552");
    dot(x + 1, 14, "#ffffff");
    box(x, 11, 3, 1, "#7a4a38");
  }

  // Blush and a smile.
  box(14, 17, 2, 1, "#ff9a9e");
  box(24, 17, 2, 1, "#ff9a9e");
  dot(17, 18, "#a8324a");
  dot(22, 18, "#a8324a");
  box(18, 19, 4, 1, "#a8324a");

  // The fringe, swept from a side part, and the locks framing her face.
  locks([[4, 16, 23], [5, 14, 25], [6, 13, 26], [7, 12, 27], [8, 12, 27]], "base");
  locks([[9, 12, 17], [9, 20, 27], [10, 12, 15], [10, 22, 27], [11, 12, 14], [11, 23, 27], [12, 12, 13], [12, 24, 27], [13, 12, 13], [13, 25, 27], [14, 12, 13], [14, 26, 27], [15, 12, 13], [15, 26, 27]], "base");
  for (let y = 16; y <= 30; y++) locks([[y, 12, 13], [y, 26, 27]], "base");
  for (let y = 16; y <= 25; y++) locks([[y, 11, 11], [y, 28, 28]], "base");
  // Shade where the fringe falls, then the shine.
  locks([[6, 17, 17], [7, 17, 18], [8, 18, 19], [9, 20, 21], [10, 22, 22], [11, 23, 23], [12, 24, 24], [13, 25, 25]], "dark");
  for (let y = 17; y <= 30; y++) locks([[y, 13, 13], [y, 26, 26]], "dark");
  locks([[5, 15, 17], [5, 21, 23], [6, 24, 25], [7, 13, 14]], "light");
  for (let y = 19; y <= 26; y++) {
    lock(12, y, "light");
    lock(27, y - 6, "light");
  }

  const { streak } = HAIR[hair];
  if (streak) {
    // Only ever paints over hair, so a streak can't spill onto her face or clothes.
    const mainTones = Object.values(HAIR[hair].main);
    const paint = (x: number, y: number, tone: keyof Tones) => {
      if (mainTones.includes(grid[y][x] ?? "")) dot(x, y, streak[tone]);
    };
    const band = (list: Span[], tone: keyof Tones) =>
      list.forEach(([y, from, to]) => {
        for (let x = from; x <= to; x++) paint(x, y, tone);
      });
    // Two broad face-framing pieces, falling from the parting.
    band([[5, 15, 18], [6, 14, 18], [7, 13, 16], [7, 19, 22], [8, 12, 15], [8, 20, 24], [9, 12, 15], [9, 22, 26], [10, 12, 14], [10, 23, 27], [11, 12, 13], [11, 24, 27]], "base");
    band([[6, 16, 17], [8, 21, 22]], "light");
    // Carrying on down as soft waves.
    for (let y = 12; y <= 31; y++) {
      const wave = Math.floor((y + 2) / 5) % 2;
      band([[y, 11 + wave, 12 + wave], [y, 26 + wave, 27 + wave]], wave ? "light" : "base");
    }
  }

  if (outfit === "classic") {
    // Little gold earrings.
    dot(13, 19, "#ffd45a");
    dot(26, 19, "#ffd45a");
  } else {
    // Silver cross earrings, and a chain with a cross at her neck.
    for (const x of [13, 26]) {
      box(x, 18, 1, 4, SILVER);
      box(x - 1, 19, 3, 1, SILVER);
    }
    for (const [x, y] of [[18, 25], [18, 26], [19, 27], [20, 27], [21, 26], [21, 25]]) dot(x, y, SILVER);
    box(19, 28, 2, 3, SILVER);
    box(18, 29, 4, 1, SILVER);
  }

  if (headset) {
    const shell = headset === "angel" ? "#ffffff" : "#1c1a22";
    const rim = headset === "angel" ? "#b9b9c6" : "#9a98a6";
    // The band over the top of her head, then down to a cup on each side.
    spans([[2, 16, 23], [3, 13, 15], [3, 24, 26], [4, 12, 12], [4, 27, 27]], shell);
    spans([[1, 16, 23], [2, 13, 15], [2, 24, 26]], rim);
    box(11, 5, 1, 8, shell);
    box(28, 5, 1, 8, shell);
    for (const x of [9, 27]) {
      box(x, 13, 4, 7, rim);
      box(x + 1, 14, 2, 5, shell);
    }
    if (headset === "cat") {
      spans([[0, 12, 12], [1, 12, 14], [0, 27, 27], [1, 25, 27], [2, 12, 15], [2, 24, 27]], shell);
      for (const x of [13, 26]) {
        dot(x, 1, "#e3242b");
        dot(x, 2, "#e3242b");
      }
    }
    if (headset === "angel") {
      // A feathered wing off each cup.
      spans([[10, 5, 6], [11, 5, 7], [12, 6, 8], [13, 5, 8], [14, 6, 8], [15, 5, 8], [16, 7, 8], [17, 8, 8]], "#ffffff");
      spans([[10, 33, 34], [11, 32, 34], [12, 31, 33], [13, 31, 34], [14, 31, 33], [15, 31, 34], [16, 31, 32], [17, 31, 31]], "#ffffff");
      for (const [x, y] of [[6, 12], [7, 13], [6, 14], [7, 15], [33, 12], [32, 13], [33, 14], [32, 15]]) dot(x, y, "#c9c9d6");
    }
  }

  if (bag === "sling") {
    // A red bag across her body, with a silver cross on it.
    for (let y = 27; y <= 39; y++) box(14 + Math.round((y - 27) * 0.85), y, 2, 1, "#a3161f");
    box(22, 40, 9, 7, "#c41f2c");
    box(22, 40, 9, 1, "#ff5a62");
    box(22, 46, 9, 1, "#7d0e13");
    box(26, 41, 1, 5, SILVER);
    box(25, 43, 3, 1, SILVER);
  } else if (bag === "backpack") {
    // The one strap, over her shoulder and down her front.
    box(24, 26, 2, 13, "#82848e");
    box(24, 33, 2, 1, SILVER);
  } else if (bag === "purse") {
    // A little black purse hanging from her hand, with a silver clasp.
    spans([[46, 29, 31], [47, 28, 28], [47, 32, 32], [48, 28, 28], [48, 32, 32]], SILVER);
    spans([[49, 27, 33]], "#4a4453");
    box(26, 50, 9, 6, "#25212c");
    box(26, 52, 9, 1, "#4a4453");
    box(29, 51, 3, 2, SILVER);
  }

  // A dark outline round the whole sprite, as game characters have.
  const filled = grid.map((row) => row.map(Boolean));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!filled[y][x] && (filled[y - 1]?.[x] || filled[y + 1]?.[x] || filled[y][x - 1] || filled[y][x + 1])) grid[y][x] = LINE;
    }
  }

  // One path for each colour.
  const paths = new Map<string, string>();
  grid.forEach((row, y) =>
    row.forEach((colour, x) => {
      if (colour) paths.set(colour, `${paths.get(colour) ?? ""}M${x} ${y}h1v1h-1z`);
    }),
  );
  return [...paths];
}

// Her character as a pixel-art game sprite. `bust` crops to the head, for the hair
// cards, and `half` to the body, for the bag cards.
export default function Avatar({
  hair,
  outfit = "classic",
  headset,
  bag,
  bust,
  half,
}: {
  hair: Hair;
  outfit?: Outfit;
  headset?: Headset;
  bag?: Bag;
  bust?: boolean;
  half?: boolean;
}) {
  // A headset needs more room than a face does.
  const crop = headset ? "4 0 32 29" : "9 1 22 27";

  return (
    <svg viewBox={half ? "8 22 29 36" : bust ? crop : `5 0 30 ${H}`} shapeRendering="crispEdges" role="img" aria-label={`Her character with ${HAIR[hair].name.toLowerCase()} hair`}>
      {sprite(hair, outfit, headset, bag).map(([colour, d]) => (
        <path key={colour} d={d} fill={colour} />
      ))}
    </svg>
  );
}
