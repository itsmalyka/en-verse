// The look of the onboarding screen while each album is on top of the deck.
// Moods and notes are our own reading of each album, not official concepts.
export type AlbumTheme = {
  note: string;
  colors: [string, string]; // top and bottom of the backdrop
  accent: string;
  glyphs: string[]; // float behind the screen, and burst out when loved
  motion: "rise" | "fall" | "drift";
  moment: string; // stamped over the card when loved
};

export const ALBUM_THEMES: Record<string, AlbumTheme> = {
  "Border: Day One": { note: "Where it all began.", colors: ["#3b4064", "#c2647a"], accent: "#ffe4d6", glyphs: ["✦", "—"], motion: "rise", moment: "⚡ LINE CROSSED" },
  "Border: Carnival": { note: "Dizzy, dazzled, one more ride.", colors: ["#9f0a2e", "#2b0710"], accent: "#fecdd3", glyphs: ["●", "▲", "■", "✦"], motion: "fall", moment: "🎡 ONE MORE RIDE" },
  "Dimension: Dilemma": { note: "Stay safe or run?", colors: ["#043d33", "#0b1f1a"], accent: "#ff7a1a", glyphs: ["☁", "☁", "🎲"], motion: "drift", moment: "🎲 YOU ROLLED" },
  "Dimension: Answer": { note: "You picked your own answer.", colors: ["#c20e30", "#6b7280"], accent: "#f5f5f0", glyphs: ["▢", "·", "✧"], motion: "drift", moment: "📸 SNAP!" },
  "Manifesto: Day 1": { note: "Say it out loud.", colors: ["#b91c1c", "#fb923c"], accent: "#fff7ed", glyphs: ["〉", ")", "✦"], motion: "rise", moment: "📣 DECLARED" },
  "Dark Blood": { note: "Some fates leave a mark.", colors: ["#050505", "#7f1d1d"], accent: "#fecaca", glyphs: ["🥀", "✝", "·"], motion: "fall", moment: "🦇 BITTEN" },
  "Orange Blood": { note: "Sweet, with a sting.", colors: ["#c2410c", "#fdba74"], accent: "#ffedd5", glyphs: ["●", "💧", "🍊"], motion: "fall", moment: "🍊 SWEET VENOM" },
  Memorabilia: { note: "Kept from another life.", colors: ["#292524", "#a8a29e"], accent: "#fef3c7", glyphs: ["🌙", "·", "✧"], motion: "drift", moment: "📖 REMEMBERED" },
  "Romance: Untold": { note: "The words you never sent.", colors: ["#9d174d", "#f9a8d4"], accent: "#fce7f3", glyphs: ["♥", "♡", "✉"], motion: "rise", moment: "💌 SEALED" },
  "Romance: Untold -daydream-": { note: "Close your eyes, you're still here.", colors: ["#1f3040", "#9ca3a8"], accent: "#bfdbfe", glyphs: ["✎", "♡", "·"], motion: "drift", moment: "💭 DAYDREAMING" },
  "Desire: Unleash": { note: "No more holding back.", colors: ["#09090b", "#6d28d9"], accent: "#d8b4fe", glyphs: ["⛓", "✦", "╱"], motion: "rise", moment: "⛓ UNLEASHED" },
  "The Sin: Vanish": { note: "Gone before they find you.", colors: ["#0b0d12", "#3f4752"], accent: "#fca5a5", glyphs: ["·", "✧", "○"], motion: "drift", moment: "🌫 VANISHED" },
  "The Sin: Parallel World": { note: "Somewhere else, we still meet.", colors: ["#5b7183", "#c3d0d8"], accent: "#ffffff", glyphs: ["❄", "·", "✧"], motion: "fall", moment: "❄ CROSSED OVER" },
  "The Sin: Bliss": { note: "Stay in this moment.", colors: ["#2a0d0d", "#8a5a1f"], accent: "#fde7c0", glyphs: ["✦", "✧", "●"], motion: "rise", moment: "✨ PURE BLISS" },
};

// For an album added to the database before it gets a theme here.
export const DEFAULT_THEME: AlbumTheme = { note: "", colors: ["#312e81", "#831843"], accent: "#f5d0fe", glyphs: ["✦", "·"], motion: "drift", moment: "♥ LOVED" };

export const themeFor = (album: string) => ALBUM_THEMES[album] ?? DEFAULT_THEME;
