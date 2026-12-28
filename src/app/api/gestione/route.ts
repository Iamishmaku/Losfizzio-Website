import { revalidateTag } from "next/cache";
import { baseMenu } from "@/data/menu";
import { validateLiveData } from "@/data/live";
import { LIVE_TAG } from "@/lib/live-server";
import { supabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase-config";

/**
 * Salvataggio della pagina /gestionale.
 * 1. controlla i dati;
 * 2. li salva su Supabase con l'accesso di chi ha fatto il login (il database accetta solo gli admin);
 * 3. aggiorna il sito: le pagine si rigenerano alla visita successiva.
 */
const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!supabaseConfigured) return reply(503, { error: "Database non ancora collegato." });

  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return reply(401, { error: "Accesso scaduto: entra di nuovo." });

  let body: { data?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply(400, { error: "Richiesta non valida" });
  }

  const ids = new Set(baseMenu.flatMap((c) => c.items.map((i) => i.id)));
  const checked = validateLiveData(body.data, ids);
  if (!checked.ok) return reply(400, { error: checked.error });
  const d = checked.data;

  const payload = {
    ...(d.dishesReady ? { dishes: d.dishes } : {}),
    items: [...ids, ...d.dishes.map((x) => x.id)].map((id) => ({
      id,
      price: d.prices[id] ?? null,
      available: !d.unavailable.includes(id),
      allergens: d.allergens[id] ?? [],
    })),
    hours: d.hours,
    closures: d.closures,
    allergensVerified: d.allergensVerified,
  };

  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/save_gestione`, {
    method: "POST",
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p: payload }),
    cache: "no-store",
  });

  if (res.status === 401 || res.status === 403) {
    return reply(403, {
      error: "Questo account non può modificare il sito. Entra con un account autorizzato.",
    });
  }
  if (!res.ok) {
    const text = await res.text();
    if (text.includes("Non autorizzato"))
      return reply(403, { error: "Questo account non è tra quelli autorizzati." });
    return reply(502, { error: `Salvataggio non riuscito (${res.status}). Riprova tra poco.` });
  }

  // Il visitatore successivo vede subito i dati nuovi
  revalidateTag(LIVE_TAG, { expire: 0 });
  return reply(200, { ok: true });
}
