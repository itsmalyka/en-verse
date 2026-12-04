import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

// Use in Client Components ("use client").
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
