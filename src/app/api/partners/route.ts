import { revalidateTag } from "next/cache";
import { baseFields, cleanFields } from "@/data/partner-cards";
import { partners } from "@/data/partners";
import { LIVE_TAG } from "@/lib/live-server";
import { supabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase-config";

/**
 * Salvataggio di una scheda partner. Il controllo su chi può scrivere lo fanno le regole del database,
 * usando l'accesso di chi ha fatto il login.
 */
const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const DENIED = "Questo account non può modificare questa scheda.";

export async function POST(request: Request) {
  if (!supabaseConfigured) return reply(503, { error: "Database non ancora collegato." });

  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return reply(401, { error: "Accesso scaduto: entra di nuovo." });

  let body: { id?: unknown; fields?: unknown; visible?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply(400, { error: "Richiesta non valida" });
  }

  const partner = partners.find((p) => p.id === body.id);
  if (!partner) return reply(400, { error: "Attività sconosciuta" });
  const { fields, errors } = cleanFields(body.fields, baseFields(partner));
  if (errors.length) return reply(400, { error: errors[0] });

  const res = await fetch(`${supabaseUrl}/rest/v1/partner_cards`, {
    method: "POST",
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify({ id: partner.id, data: fields, visible: body.visible !== false }),
    cache: "no-store",
  });

  if (res.status === 401 || res.status === 403) return reply(403, { error: DENIED });
  if (!res.ok) return reply(502, { error: `Salvataggio non riuscito (${res.status}). Riprova tra poco.` });
  if (!((await res.json()) as unknown[]).length) return reply(403, { error: DENIED });

  revalidateTag(LIVE_TAG, { expire: 0 });
  return reply(200, { ok: true });
}
