import type { DayKey, Season, TimeSlot } from "./site";
import json from "./gestione.json";

/**
 * Dati che il titolare può cambiare dalla pagina /gestione (salvati in src/data/gestione.json).
 */
export interface GestioneData {
  _nota?: string;
  /** Chiusure straordinarie, date "AAAA-MM-GG" a estremi inclusi. */
  closures: { from: string; to: string }[];
  hours: Record<Season, Record<DayKey, TimeSlot[]>>;
  /** Prezzi cambiati rispetto al menu (id → prezzo; null = "prezzo su richiesta"). */
  prices: Record<string, number | null>;
  /** Piatti nascosti dal menu perché non disponibili. */
  unavailable: string[];
}

export const gestione = json as unknown as GestioneData;

const DAYS: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const SEASONS: Season[] = ["winter", "summer"];
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Controlla i dati arrivati dalla pagina /gestione. Restituisce i dati puliti oppure il primo errore trovato.
 */
export function validateGestione(
  input: unknown,
  menuIds: Set<string>,
): { ok: true; data: GestioneData } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error });
  if (!input || typeof input !== "object") return fail("Dati mancanti");
  const d = input as Record<string, unknown>;

  if (!Array.isArray(d.closures) || d.closures.length > 30) return fail("Chiusure non valide");
  const closures: GestioneData["closures"] = [];
  for (const c of d.closures as { from?: unknown; to?: unknown }[]) {
    if (typeof c?.from !== "string" || typeof c?.to !== "string" || !DATE.test(c.from) || !DATE.test(c.to))
      return fail("Data di chiusura non valida");
    if (c.to < c.from) return fail(`La chiusura dal ${c.from} finisce prima di iniziare`);
    closures.push({ from: c.from, to: c.to });
  }
  closures.sort((a, b) => a.from.localeCompare(b.from));

  const hoursIn = d.hours as Record<string, Record<string, unknown>> | undefined;
  if (!hoursIn || typeof hoursIn !== "object") return fail("Orari mancanti");
  const hours = {} as GestioneData["hours"];
  for (const s of SEASONS) {
    hours[s] = {} as Record<DayKey, TimeSlot[]>;
    for (const day of DAYS) {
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
  const prices: GestioneData["prices"] = {};
  for (const [id, p] of Object.entries(d.prices as Record<string, unknown>)) {
    if (!menuIds.has(id)) return fail(`Piatto sconosciuto: ${id}`);
    if (
      p !== null &&
      (typeof p !== "number" || !Number.isFinite(p) || p < 0 || p > 500 || Math.round(p * 100) !== p * 100)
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

  return { ok: true, data: { _nota: gestione._nota, closures, hours, prices, unavailable } };
}
