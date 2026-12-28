import { supabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase-config";

/**
 * Chiamata ogni giorno da Vercel (vercel.json → crons): una lettura leggera tiene attivo il progetto
 * Supabase gratuito, che altrimenti dopo una settimana senza richieste viene messo in pausa.
 */
export async function GET() {
  if (!supabaseConfigured) return Response.json({ ok: true, supabase: false });
  const res = await fetch(`${supabaseUrl}/rest/v1/settings?select=id&id=eq.1`, {
    headers: { apikey: supabaseKey },
    cache: "no-store",
  });
  return Response.json(
    { ok: res.ok },
    { status: res.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } },
  );
}
