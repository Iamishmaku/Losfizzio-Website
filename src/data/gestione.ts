import type { DayKey, Season, TimeSlot } from "./site";
import json from "./gestione.json";

/**
 * Orari, chiusure e prezzi di partenza (src/data/gestione.json), usati solo se Supabase non è collegato.
 * Con il database collegato valgono i dati salvati dalla pagina /gestionale.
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
