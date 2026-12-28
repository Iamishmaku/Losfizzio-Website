import type { DayKey, Season, TimeSlot } from "./site";
import { baseMenu, type MenuCategory } from "./menu";
import { allergenKeys, allergensOf, type Allergen } from "./allergens";
import { dayOrder } from "./site";
import { gestione } from "./gestione";
import { dishToMenuItem, validateDishes, type CustomDish } from "./dishes";

/**
 * Dati che il titolare cambia dalla pagina /gestionale: stanno nel database Supabase.
 * Se Supabase non è configurato, il sito usa i valori scritti nel codice (gestione.json, menu.ts, allergens.ts).
 */
export interface Schedule {
  hours: Record<Season, Record<DayKey, TimeSlot[]>>;
  /** Chiusure straordinarie, date "AAAA-MM-GG" a estremi inclusi. */
  closures: { from: string; to: string }[];
}

export interface LiveData extends Schedule {
  /** Prezzo di ogni piatto (null = "prezzo su richiesta"). */
  prices: Record<string, number | null>;
  /** Piatti nascosti perché non disponibili. */
  unavailable: string[];
  allergens: Record<string, Allergen[]>;
  /** Finché è false gli allergeni non compaiono sul sito. */
  allergensVerified: boolean;
  /** Piatti aggiunti dal gestionale. */
  dishes: CustomDish[];
  /** False se il database non ha ancora la tabella dei piatti aggiunti (supabase/schema.sql da rieseguire). */
  dishesReady: boolean;
}

/** Valori scritti nel codice: usati senza Supabase, o per i piatti che nel database non ci sono ancora. */
export function localLiveData(): LiveData {
  const items = baseMenu.flatMap((c) => c.items);
  return {
    hours: gestione.hours,
    closures: gestione.closures,
    prices: Object.fromEntries(
      items.map((i) => [i.id, i.id in gestione.prices ? gestione.prices[i.id] : (i.price ?? null)]),
    ),
    unavailable: gestione.unavailable,
    allergens: Object.fromEntries(items.map((i) => [i.id, allergensOf(i.id)])),
    allergensVerified: false,
    dishes: [],
    dishesReady: true,
  };
}

/** Il menu del sito con prezzi e disponibilità presi dai dati del titolare. */
export function buildMenu(live: LiveData): MenuCategory[] {
  return baseMenu
    .map((c) => ({
      ...c,
      items: [...c.items, ...live.dishes.filter((d) => d.category === c.id).map(dishToMenuItem)]
        .filter((i) => !live.unavailable.includes(i.id))
        .map((i) => (i.id in live.prices ? { ...i, price: live.prices[i.id] ?? undefined } : i)),
    }))
    .filter((c) => c.items.length > 0);
}

/** Righe lette dal database Supabase (tabelle di supabase/schema.sql). */
export interface LiveRows {
  items: { id: string; price: number | string | null; available: boolean; allergens: string[] }[];
  hours: { season: string; day: string; slots: TimeSlot[] }[];
  closures: { date_from: string; date_to: string }[];
  settings: { allergens_verified: boolean }[];
  /** null = la tabella non esiste ancora nel database. */
  dishes: CustomDish[] | null;
}

/** Unisce i dati del database a quelli del codice (i piatti che nel database mancano tengono i valori del codice). */
export function liveFromRows(rows: LiveRows, local = localLiveData()): LiveData {
  const live: LiveData = {
    ...local,
    hours: structuredClone(local.hours),
    prices: { ...local.prices },
    allergens: { ...local.allergens },
    unavailable: [],
    dishes: rows.dishes ?? [],
    dishesReady: rows.dishes !== null,
  };
  for (const d of live.dishes) {
    live.prices[d.id] = null;
    live.allergens[d.id] = [];
  }
  const known = new Set(rows.items.map((i) => i.id));
  live.unavailable = local.unavailable.filter((id) => !known.has(id));
  for (const i of rows.items) {
    if (!(i.id in live.prices)) continue; // piatto tolto dal codice o dal gestionale
    live.prices[i.id] = i.price === null ? null : Number(i.price);
    if (!i.available) live.unavailable.push(i.id);
    live.allergens[i.id] = i.allergens.filter((a): a is Allergen =>
      (allergenKeys as readonly string[]).includes(a),
    );
  }
  for (const h of rows.hours) {
    if ((h.season === "winter" || h.season === "summer") && dayOrder.includes(h.day as DayKey))
      live.hours[h.season][h.day as DayKey] = h.slots;
  }
  live.closures = rows.closures.map((c) => ({ from: c.date_from, to: c.date_to }));
  live.allergensVerified = rows.settings[0]?.allergens_verified ?? false;
  return live;
}

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Controlla i dati arrivati dalla pagina /gestionale. Restituisce i dati puliti oppure il primo errore trovato. */
export function validateLiveData(
  input: unknown,
  baseIds: Set<string>,
): { ok: true; data: LiveData } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error });
  if (!input || typeof input !== "object") return fail("Dati mancanti");
  const d = input as Record<string, unknown>;

  const dishes = validateDishes(d.dishes ?? []);
  if (!dishes.ok) return fail(dishes.error);
  const menuIds = new Set([...baseIds, ...dishes.data.map((x) => x.id)]);

  if (!Array.isArray(d.closures) || d.closures.length > 30) return fail("Chiusure non valide");
  const closures: LiveData["closures"] = [];
  for (const c of d.closures as { from?: unknown; to?: unknown }[]) {
    if (typeof c?.from !== "string" || typeof c?.to !== "string" || !DATE.test(c.from) || !DATE.test(c.to))
      return fail("Data di chiusura non valida");
    if (c.to < c.from) return fail(`La chiusura dal ${c.from} finisce prima di iniziare`);
    closures.push({ from: c.from, to: c.to });
  }
  closures.sort((a, b) => a.from.localeCompare(b.from));

  const hoursIn = d.hours as Record<string, Record<string, unknown>> | undefined;
  if (!hoursIn || typeof hoursIn !== "object") return fail("Orari mancanti");
  const hours = {} as LiveData["hours"];
  for (const s of ["winter", "summer"] as Season[]) {
    hours[s] = {} as Record<DayKey, TimeSlot[]>;
    for (const day of dayOrder) {
      const slots = hoursIn[s]?.[day];
      if (!Array.isArray(slots) || slots.length > 3) return fail("Orari non validi");
      hours[s][day] = [];
      for (const sl of slots as { open?: unknown; close?: unknown }[]) {
        if (
          typeof sl?.open !== "string" ||
          typeof sl?.close !== "string" ||
          !TIME.test(sl.open) ||
          !TIME.test(sl.close)
        )
          return fail("Orario non valido");
        if (sl.close <= sl.open) return fail(`L'orario ${sl.open}–${sl.close} chiude prima di aprire`);
        hours[s][day].push({ open: sl.open, close: sl.close });
      }
    }
  }

  if (!d.prices || typeof d.prices !== "object" || Array.isArray(d.prices)) return fail("Prezzi non validi");
  const prices: LiveData["prices"] = {};
  for (const [id, p] of Object.entries(d.prices as Record<string, unknown>)) {
    if (!menuIds.has(id)) return fail(`Piatto sconosciuto: ${id}`);
    if (
      p !== null &&
      (typeof p !== "number" ||
        !Number.isFinite(p) ||
        p < 0 ||
        p > 500 ||
        Math.abs(Math.round(p * 100) - p * 100) > 1e-6)
    )
      return fail(`Prezzo non valido per ${id}`);
    prices[id] = p;
  }

  if (!Array.isArray(d.unavailable)) return fail("Piatti non disponibili non validi");
  const unavailable: string[] = [];
  for (const id of d.unavailable) {
    if (typeof id !== "string" || !menuIds.has(id)) return fail(`Piatto sconosciuto: ${String(id)}`);
    if (!unavailable.includes(id)) unavailable.push(id);
  }

  if (!d.allergens || typeof d.allergens !== "object" || Array.isArray(d.allergens))
    return fail("Allergeni non validi");
  const allergens: LiveData["allergens"] = {};
  for (const [id, list] of Object.entries(d.allergens as Record<string, unknown>)) {
    if (!menuIds.has(id)) return fail(`Piatto sconosciuto: ${id}`);
    if (!Array.isArray(list) || list.some((a) => !(allergenKeys as readonly string[]).includes(a)))
      return fail(`Allergeni non validi per ${id}`);
    allergens[id] = allergenKeys.filter((a) => list.includes(a));
  }

  return {
    ok: true,
    data: {
      closures,
      hours,
      prices,
      unavailable,
      allergens,
      allergensVerified: d.allergensVerified === true,
      dishes: dishes.data,
      dishesReady: d.dishesReady !== false,
    },
  };
}
