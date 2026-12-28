import { cacheLife, cacheTag } from "next/cache";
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

  const [items, hours, closures, settings] = await Promise.all([
    rest<LiveRows["items"]>("menu_items?select=id,price,available,allergens"),
    rest<LiveRows["hours"]>("opening_hours?select=season,day,slots"),
    rest<LiveRows["closures"]>("closures?select=date_from,date_to&order=date_from"),
    rest<LiveRows["settings"]>("settings?select=allergens_verified&id=eq.1"),
  ]);
  return liveFromRows({ items, hours, closures, settings }, local);
}
