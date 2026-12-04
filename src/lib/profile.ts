import { SONG_LIMIT } from "./songs";

// Every choice offered during onboarding. The server validates against these.
export const MEMBERS = ["Jungwon", "Heeseung", "Jay", "Jake", "Sunghoon", "Sunoo", "Ni-ki"];

// Shown on the member cards once they flip. Photos are in public/assets/bias.
export const MEMBER_NICKNAMES: Record<string, string> = {
  Jungwon: "Sheep Garden",
  Heeseung: "Bambi",
  Jay: "Jjongsaeng",
  Jake: "Ikeu",
  Sunghoon: "Baekgu",
  Sunoo: "Ddeonu",
  "Ni-ki": "Nishimura-Manimura",
};

export const ALBUMS = [
  "Border: Day One", "Border: Carnival", "Dimension: Dilemma", "Dimension: Answer", "Manifesto: Day 1",
  "Dark Blood", "Orange Blood", "Memorabilia", "Romance: Untold", "Desire: Unleash", "The Sin: Vanish",
];

// Files in public/assets/albums. Albums without one get a drawn cover.
export const ALBUM_COVERS: Record<string, string> = {
  "Manifesto: Day 1": "MANIFESTO DAY 1.jpeg",
  "Dark Blood": "Dark Blood.jpeg",
  "Orange Blood": "Orange Blood.jpeg",
  Memorabilia: "Memorabilia.jpeg",
  "Romance: Untold": "Romance Untold.jpeg",
  "Desire: Unleash": "Desire Unleash.jpeg",
};

export const ERAS = ["Border", "Dimension", "Manifesto", "Blood", "Romance", "Desire", "The Sin"];

export const INTERESTS = ["Chatting", "Gaming", "Music", "Fan art", "Streaming", "Photocards", "Dance covers", "Fan fiction"];

export const AVATARS = ["cat", "bunny", "bear", "fox", "ghost", "bat"];

export const ACCESSORIES = ["none", "headphones", "stars", "fangs", "bow"];

export const COLORS = ["#c4b5fd", "#f9a8d4", "#fdba74", "#fde68a", "#a5f3fc", "#86efac", "#fca5a5"];

// A badge is stored as "<emoji> <their own words>". The column holds 40 characters.
export const BADGE_EMOJIS = ["🌙", "☀️", "📸", "🎧", "🎨", "🦇", "✨", "💜", "🖤", "🌸", "🍒", "🐱", "🦊", "🔥", "🎮", "📚", "🎤", "💃", "🌊", "👑"];
export const BADGE_TEXT_LIMIT = 32;

export function splitBadge(badge: string) {
  const [first, ...rest] = badge.split(" ");
  return BADGE_EMOJIS.includes(first)
    ? { emoji: first, text: rest.join(" ") }
    : { emoji: BADGE_EMOJIS[0], text: badge };
}

function validBadge(badge: string) {
  if (!badge) return true;
  const { emoji, text } = splitBadge(badge);
  return badge === `${emoji} ${text}` && text.trim().length > 0 && text.length <= BADGE_TEXT_LIMIT;
}

export type Profile = {
  username: string;
  display_name: string;
  avatar: string; // "preset:<name>" or a path in the avatars bucket
  accessory: string;
  color: string;
  badge: string;
  biases: string[];
  bias_wreckers: string[];
  favorite_albums: string[];
  favorite_era: string;
  favorite_songs: string[];
  interests: string[];
};

export const EMPTY_PROFILE: Profile = {
  username: "",
  display_name: "",
  avatar: "preset:cat",
  accessory: "none",
  color: COLORS[0],
  badge: "",
  biases: [],
  bias_wreckers: [],
  favorite_albums: [],
  favorite_era: "",
  favorite_songs: [],
  interests: [],
};

export const PROFILE_COLUMNS = Object.keys(EMPTY_PROFILE).join(", ") + ", onboarded_at";

/** Turns a database row (with nulls) into a complete Profile, dropping other keys. */
export function toProfile(row: object | null): Profile {
  const values = (row ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(EMPTY_PROFILE).map(([key, fallback]) => [key, values[key] ?? fallback]),
  ) as Profile;
}

export function randomUsername() {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  const first = pick(["moonlit", "starry", "sunset", "polaroid", "velvet", "dreamy", "cherry"]);
  const second = pick(["engene", "jake", "shine", "sunoo", "jay", "wonie", "hoon", "riki"]);
  return `${first}${second}${Math.floor(Math.random() * 90) + 10}`;
}

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

// The columns each welcome step fills in, in step order.
export const STEP_FIELDS: (keyof Profile)[][] = [
  ["username", "display_name"],
  ["avatar", "accessory", "color"],
  ["badge"],
  ["biases"],
  ["bias_wreckers"],
  ["favorite_albums"],
  ["favorite_era"],
  ["favorite_songs"],
  ["interests"],
];

/** Returns what's wrong with a profile, or null if it can be saved. */
export function profileError(p: Profile): string | null {
  const within = (list: string[], allowed: string[]) => list.every((item) => allowed.includes(item));
  const optional = (value: string, allowed: string[]) => !value || allowed.includes(value);

  if (!USERNAME_PATTERN.test(p.username)) return "Usernames are 3–20 characters: letters, numbers and underscores.";
  if (!p.display_name || p.display_name.length > 50) return "Enter a display name of up to 50 characters.";
  if (!p.biases.length || !within(p.biases, MEMBERS)) return "Choose at least one bias.";
  if (p.favorite_songs.length > SONG_LIMIT || p.favorite_songs.some((song) => song.length > 60)) {
    return `Add up to ${SONG_LIMIT} songs, 60 characters each.`;
  }
  if (p.avatar.startsWith("preset:") && !AVATARS.includes(p.avatar.slice(7))) return "Choose an avatar.";
  if (!validBadge(p.badge)) return `Your badge can be up to ${BADGE_TEXT_LIMIT} characters.`;
  if (
    !ACCESSORIES.includes(p.accessory) ||
    !COLORS.includes(p.color) ||
    !within(p.bias_wreckers, MEMBERS) ||
    !within(p.favorite_albums, ALBUMS) ||
    !optional(p.favorite_era, ERAS) ||
    !within(p.interests, INTERESTS)
  ) {
    return "One of your choices isn't available. Pick it again.";
  }
  return null;
}
