import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./supabase-config";

let client: SupabaseClient | null = null;

/** Collegamento a Supabase dal browser: usato solo dalla pagina /gestionale (login e lettura dei dati). */
export function supabaseBrowser() {
  return (client ??= createClient(supabaseUrl, supabaseKey));
}
