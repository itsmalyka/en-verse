import type { Person } from "./chat";
import { supabaseUrl } from "./supabase/env";

// The choices for a sticky note. Fonts must match the check in the wall_notes table.
export const PAPERS = ["#fef08a", "#fbcfe8", "#ddd6fe", "#bae6fd", "#bbf7d0", "#fed7aa", "#ffffff", "#2e1065"];
export const INKS = ["#1f2937", "#6d28d9", "#be185d", "#1d4ed8", "#047857", "#b91c1c", "#ffffff"];
export const NOTE_EMOJIS = ["💜", "✨", "🌙", "🦇", "🍒", "🌸", "🔥", "🎤", "🎧", "📸", "🥹", "😭", "🫶", "👑"];
export const NOTE_LIMIT = 280;

export type NoteStyle = { body: string; paper: string; ink: string; font: string };
export type WallNote = NoteStyle & {
  id: number;
  author_id: string;
  image_path: string | null;
  created_at: string;
  profiles: Person;
};

export const wallImageUrl = (path: string) => `${supabaseUrl}/storage/v1/object/public/wall/${path}`;
