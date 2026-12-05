import { createClient } from "./supabase/server";

export type Album = { name: string; cover: string | null };

/** Every album, in display order. */
export async function getAlbums(): Promise<Album[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("albums").select("name, cover").order("sort_order");
  if (error) throw new Error(`Couldn't load the albums: ${error.message}`);
  return data;
}
