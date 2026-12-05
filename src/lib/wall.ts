import type { Person } from "./chat";
import { supabaseUrl } from "./supabase/env";

// The choices for a sticky note. Fonts must match the check in the wall_notes table.
export const PAPERS = ["#fef08a", "#fbcfe8", "#ddd6fe", "#bae6fd", "#bbf7d0", "#fed7aa", "#ffffff", "#2e1065"];
export const INKS = ["#1f2937", "#6d28d9", "#be185d", "#1d4ed8", "#047857", "#b91c1c", "#ffffff", "#fb923c"];
// Album notes. Each is drawn as its own object (see components/wall/note.tsx).
// Keys must match the check on wall_notes.theme.
export type NoteTheme = {
  key: string;
  name: string;
  paper: string;
  ink: string;
  font: string;
  pin: "wax" | "safety" | "tape" | "thorn" | "ribbon";
  prompt: string;
  reaction: string;
  // The whole "New note" screen while this theme is picked. Dark enough for white text.
  backdrop: { colors: [string, string]; accent: string; glyphs: string[]; motion: "rise" | "fall" | "drift" };
};

export const THEMES: NoteTheme[] = [
  { key: "dark-blood", name: "Dark Blood", paper: "#6b0f2a", ink: "#ffffff", font: "serif", pin: "thorn", prompt: "Confess your fate…", reaction: "🦇", backdrop: { colors: ["#050505", "#6b0f2a"], accent: "#fecaca", glyphs: ["🥀", "·", "✝"], motion: "fall" } },
  { key: "romance", name: "Romance: Untold", paper: "#fbcfe8", ink: "#831843", font: "hand", pin: "wax", prompt: "The words you never sent…", reaction: "💌", backdrop: { colors: ["#831843", "#db2777"], accent: "#fce7f3", glyphs: ["♥", "♡", "✉"], motion: "rise" } },
  { key: "orange-blood", name: "Orange Blood", paper: "#ffead5", ink: "#5a2e0e", font: "hand", pin: "ribbon", prompt: "Something sweet, with a sting…", reaction: "🌼", backdrop: { colors: ["#7c2d12", "#ea7a45"], accent: "#ffedd5", glyphs: ["🌼", "🌸", "🍃"], motion: "fall" } },
  { key: "dilemma", name: "Dimension: Dilemma", paper: "#111111", ink: "#fb923c", font: "marker", pin: "safety", prompt: "Stay or run? Say why…", reaction: "🎲", backdrop: { colors: ["#043d33", "#0b1f1a"], accent: "#ff7a1a", glyphs: ["🎲", "·", "✦"], motion: "drift" } },
  { key: "answer", name: "Dimension: Answer", paper: "#f5f5f0", ink: "#9f0a2e", font: "hand", pin: "tape", prompt: "Caption your moment…", reaction: "📸", backdrop: { colors: ["#9f0a2e", "#4b5563"], accent: "#f5f5f0", glyphs: ["▢", "◣", "◥"], motion: "drift" } },
  { key: "manifesto", name: "Manifesto: Day 1", paper: "#dc2626", ink: "#ffffff", font: "marker", pin: "tape", prompt: "Declare it, ENGENE…", reaction: "📣", backdrop: { colors: ["#7f1d1d", "#dc2626"], accent: "#fff7ed", glyphs: ["📣", "✦", ")"], motion: "rise" } },
  { key: "memorabilia", name: "Memorabilia", paper: "#f5ecd7", ink: "#3f2f1e", font: "type", pin: "thorn", prompt: "A memory to keep…", reaction: "🌙", backdrop: { colors: ["#292524", "#7c6a50"], accent: "#fef3c7", glyphs: ["🌙", "·", "✧"], motion: "drift" } },
  { key: "vanish", name: "The Sin: Vanish", paper: "#c19a6b", ink: "#3b2410", font: "type", pin: "tape", prompt: "Leave a secret, partner…", reaction: "🤠", backdrop: { colors: ["#4a2340", "#b45f2b"], accent: "#fde7c0", glyphs: ["·", "✦", "🌾"], motion: "drift" } },
];
export const themeOf = (key?: string | null) => THEMES.find((theme) => theme.key === key);

export const NOTE_EMOJIS = ["💜", "✨", "🌙", "🦇", "🍒", "🌸", "🔥", "🎤", "🎧", "📸", "🥹", "😭", "🫶", "👑"];
export const NOTE_LIMIT = 280;

export type NoteStyle = { body: string; paper: string; ink: string; font: string; theme?: string | null };
export type WallNote = NoteStyle & {
  id: number;
  author_id: string;
  image_path: string | null;
  created_at: string;
  profiles: Person;
};

export const wallImageUrl = (path: string) => `${supabaseUrl}/storage/v1/object/public/wall/${path}`;
