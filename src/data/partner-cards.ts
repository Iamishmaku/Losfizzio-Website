import { partners, type Partner } from "./partners";
import { locales, type Localized } from "@/i18n/config";

/**
 * Le schede delle attività amiche modificabili dal gestionale (tabella partner_cards di Supabase).
 * I valori di partenza sono in partners.ts; nel database ci sono solo le versioni salvate dal gestionale.
 * Tutto quello che arriva dal database viene ricontrollato qui: chi ha un accesso "partner" scrive solo
 * nella propria scheda, ma può farlo anche senza passare dalla pagina.
 */

/** Testo in italiano (obbligatorio) con inglese e tedesco facoltativi. */
export interface Translated {
  it: string;
  en: string;
  de: string;
}

export interface PartnerFields {
  description: Translated;
  /** Un servizio per riga. */
  services: Translated;
  hours: Translated;
  phone: string;
  email: string;
  website: string;
  instagram: string;
  facebook: string;
  street: string;
  postalCode: string;
  city: string;
  province: string;
}

export interface PartnerRow {
  id: string;
  data: unknown;
  visible: boolean;
}

const joined = (list: Localized[], l: "it" | "en" | "de") => list.map((s) => s[l]).join("\n");
const three = (v?: Localized): Translated => ({ it: v?.it ?? "", en: v?.en ?? "", de: v?.de ?? "" });

/** I campi come sono scritti in partners.ts. */
export function baseFields(p: Partner): PartnerFields {
  return {
    description: three(p.description),
    services: { it: joined(p.services, "it"), en: joined(p.services, "en"), de: joined(p.services, "de") },
    hours: three(p.hours),
    phone: p.phone?.display ?? "",
    email: p.email ?? "",
    website: p.website ?? "",
    instagram: p.instagram ?? "",
    facebook: p.facebook ?? "",
    street: p.address?.street ?? "",
    postalCode: p.address?.postalCode ?? "",
    city: p.address?.city ?? "",
    province: p.address?.province ?? "",
  };
}

const url = (host?: string) =>
  new RegExp(`^https://${host ? `(www\\.)?${host}\\.com/` : ""}[^\\s"'<>\\\\]{1,200}$`, "i");

/** Per ogni campo a una riga: lunghezza massima, formato accettato (vuoto = non mostrato) e messaggio. */
const RULES: Record<Exclude<keyof PartnerFields, "description" | "services" | "hours">, [RegExp, string]> = {
  phone: [/^\+?[0-9][0-9 ]{4,19}$/, "Telefono: solo numeri e spazi"],
  email: [/^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i, "Email non valida"],
  website: [url(), "Il sito web deve iniziare con https://"],
  instagram: [url("instagram"), "Instagram: incolla l'indirizzo che inizia con https://www.instagram.com/"],
  facebook: [url("facebook"), "Facebook: incolla l'indirizzo che inizia con https://www.facebook.com/"],
  street: [/^.{1,80}$/, "Via troppo lunga"],
  postalCode: [/^\d{5}$/, "Il CAP ha 5 cifre"],
  city: [/^.{1,60}$/, "Nome del comune troppo lungo"],
  province: [/^[A-Z]{2}$/, "Provincia: due lettere maiuscole, es. TN"],
};

const LIMITS = { description: 600, services: 500, hours: 250 } as const;

const text = (v: unknown) => (typeof v === "string" ? v.replace(/\r/g, "").trim() : null);

/**
 * Pulisce i dati di una scheda. `errors` elenca cosa non va; per i campi mancanti o sbagliati
 * restano i valori di partenza, così sul sito non finisce mai niente di strano.
 */
export function cleanFields(
  input: unknown,
  base: PartnerFields,
): { fields: PartnerFields; errors: string[] } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const fields = structuredClone(base);
  const errors: string[] = [];

  for (const key of ["description", "services", "hours"] as const) {
    const value = raw[key] as Partial<Translated> | undefined;
    if (!value) continue;
    for (const l of ["it", "en", "de"] as const) {
      const t = text(value[l]);
      if (t === null) continue;
      if (t.length > LIMITS[key]) errors.push(`Testo troppo lungo (massimo ${LIMITS[key]} lettere)`);
      else fields[key][l] = t;
    }
  }
  if (!fields.description.it) {
    errors.push("La descrizione in italiano è obbligatoria");
    fields.description = { ...base.description };
  }
  if (fields.services.it.split("\n").length > 8) {
    errors.push("Al massimo 8 servizi");
    fields.services = { ...base.services };
  }

  for (const [key, [format, message]] of Object.entries(RULES) as [keyof typeof RULES, [RegExp, string]][]) {
    const t = text(raw[key]);
    if (t === null) continue;
    if (t === "" || format.test(t)) fields[key] = t;
    else errors.push(message);
  }
  return { fields, errors };
}

/**
 * Testo nelle 6 lingue. Se l'italiano è cambiato, le traduzioni rimaste uguali a quelle vecchie
 * non si usano (direbbero un'altra cosa): si mostra l'inglese nuovo o, in mancanza, l'italiano.
 */
function translate(v: Translated, old?: Localized): Localized {
  if (old && v.it === old.it) return { ...old, en: v.en || old.en, de: v.de || old.de };
  const en = v.en && v.en !== old?.en ? v.en : v.it;
  const de = v.de && v.de !== old?.de ? v.de : en;
  return Object.fromEntries(locales.map((l) => [l, l === "it" ? v.it : l === "de" ? de : en])) as Localized;
}

function services(v: Translated, old: Localized[]): Localized[] {
  const lines = (s: string) => s.split("\n").map((x) => x.trim());
  const [it, en, de] = [lines(v.it), lines(v.en), lines(v.de)];
  return it.flatMap((line, i) => {
    if (!line) return [];
    const same = old.find((s) => s.it === line);
    if (same) return [same];
    const fresh = (value: string | undefined, l: "en" | "de") =>
      value && !old.some((s) => s[l] === value) ? value : "";
    return [translate({ it: line, en: fresh(en[i], "en"), de: fresh(de[i], "de") })];
  });
}

export function applyFields(p: Partner, f: PartnerFields): Partner {
  const tel = f.phone.replace(/\s+/g, "");
  return {
    ...p,
    description: translate(f.description, p.description),
    services: services(f.services, p.services),
    hours: f.hours.it ? translate(f.hours, p.hours) : undefined,
    phone: tel ? { display: f.phone, tel: tel.startsWith("+") ? tel : `+39${tel}` } : undefined,
    email: f.email || undefined,
    website: f.website || undefined,
    instagram: f.instagram || undefined,
    facebook: f.facebook || undefined,
    address:
      f.street && f.city
        ? { street: f.street, postalCode: f.postalCode, city: f.city, province: f.province }
        : undefined,
  };
}

/** Le attività da mostrare sul sito, con le modifiche salvate. */
export function livePartners(rows: PartnerRow[] | null): Partner[] {
  return partners.flatMap((p) => {
    const row = rows?.find((r) => r.id === p.id);
    if (!row) return [p];
    if (!row.visible) return [];
    return [applyFields(p, cleanFields(row.data, baseFields(p)).fields)];
  });
}
