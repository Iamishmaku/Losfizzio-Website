import { cacheLife, cacheTag } from "next/cache";
import { livePartners, type PartnerRow } from "@/data/partner-cards";
import { liveFromRows, localLiveData, type LiveData, type LiveRows } from "@/data/live";
import { supabaseConfigured, supabaseKey, supabaseUrl } from "./supabase-config";

export const LIVE_TAG = "gestione";

async function rest<T>(path: string): Promise<T> {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: supabaseKey, Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase ${path}: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

/** I piatti aggiunti: null se il database non ha ancora la tabella (così il sito si pubblica lo stesso). */
async function restDishes(): Promise<LiveRows["dishes"]> {
  const res = await fetch(
    `${supabaseUrl}/rest/v1/custom_dishes?select=id,category,name,ingredients,extra,vegetarian,spicy&order=sort`,
    { headers: { apikey: supabaseKey, Accept: "application/json" }, cache: "no-store" },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Supabase custom_dishes: ${res.status} ${await res.text()}`);
  return (await res.json()) as LiveRows["dishes"];
}

/**
 * Dati del titolare dal database, tenuti in cache finché non si salva dalla pagina /gestionale
 * (che chiama revalidateTag). Se il database non risponde la pubblicazione si ferma con un errore,
 * così online resta la versione precedente e non compaiono prezzi o orari vecchi.
 */
export async function getLiveData(): Promise<LiveData> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife("max");

  const local = localLiveData();
  if (!supabaseConfigured) return local;

  const [items, hours, closures, settings, dishes] = await Promise.all([
    rest<LiveRows["items"]>("menu_items?select=id,price,available,allergens"),
    rest<LiveRows["hours"]>("opening_hours?select=season,day,slots"),
    rest<LiveRows["closures"]>("closures?select=date_from,date_to&order=date_from"),
    rest<LiveRows["settings"]>("settings?select=allergens_verified&id=eq.1"),
    restDishes(),
  ]);
  return liveFromRows({ items, hours, closures, settings, dishes }, local);
}

/** Le schede delle attività amiche salvate dal gestionale: null se la tabella non c'è ancora. */
export async function getPartnerCards(): Promise<PartnerRow[] | null> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife("max");

  if (!supabaseConfigured) return [];
  const res = await fetch(`${supabaseUrl}/rest/v1/partner_cards?select=id,data,visible`, {
    headers: { apikey: supabaseKey, Accept: "application/json" },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Supabase partner_cards: ${res.status} ${await res.text()}`);
  return (await res.json()) as PartnerRow[];
}

/** Le attività amiche da mostrare sul sito. */
export async function getPartners() {
  return livePartners(await getPartnerCards());
}
