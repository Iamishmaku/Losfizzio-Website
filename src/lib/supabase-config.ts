/**
 * Collegamento a Supabase. Le due chiavi sono pubbliche per natura (finiscono nel browser):
 * a proteggere i dati sono le regole del database (supabase/schema.sql), non la segretezza della chiave.
 * Su Vercel: Settings → Environment Variables → NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "") ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);
