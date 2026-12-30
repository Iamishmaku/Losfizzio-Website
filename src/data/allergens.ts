import type { Locale } from "@/i18n/config";

/**
 * I 14 allergeni del Regolamento UE 1169/2011 (allegato II), nell'ordine ufficiale.
 */
export const allergenKeys = [
  "glutine",
  "crostacei",
  "uova",
  "pesce",
  "arachidi",
  "soia",
  "latte",
  "fruttaGuscio",
  "sedano",
  "senape",
  "sesamo",
  "solfiti",
  "lupini",
  "molluschi",
] as const;

export type Allergen = (typeof allergenKeys)[number];

export const allergenNames: Record<Allergen, Record<Locale, string>> = {
  glutine: { it: "Glutine", en: "Gluten", de: "Gluten", pl: "Gluten", sk: "Lepok", cs: "Lepek" },
  crostacei: {
    it: "Crostacei",
    en: "Crustaceans",
    de: "Krebstiere",
    pl: "Skorupiaki",
    sk: "Kôrovce",
    cs: "Korýši",
  },
  uova: { it: "Uova", en: "Eggs", de: "Eier", pl: "Jaja", sk: "Vajcia", cs: "Vejce" },
  pesce: { it: "Pesce", en: "Fish", de: "Fisch", pl: "Ryby", sk: "Ryby", cs: "Ryby" },
  arachidi: {
    it: "Arachidi",
    en: "Peanuts",
    de: "Erdnüsse",
    pl: "Orzeszki ziemne",
    sk: "Arašidy",
    cs: "Arašídy",
  },
  soia: { it: "Soia", en: "Soy", de: "Soja", pl: "Soja", sk: "Sója", cs: "Sója" },
  latte: { it: "Latte", en: "Milk", de: "Milch", pl: "Mleko", sk: "Mlieko", cs: "Mléko" },
  fruttaGuscio: {
    it: "Frutta a guscio",
    en: "Tree nuts",
    de: "Schalenfrüchte",
    pl: "Orzechy",
    sk: "Orechy",
    cs: "Skořápkové plody",
  },
  sedano: { it: "Sedano", en: "Celery", de: "Sellerie", pl: "Seler", sk: "Zeler", cs: "Celer" },
  senape: { it: "Senape", en: "Mustard", de: "Senf", pl: "Gorczyca", sk: "Horčica", cs: "Hořčice" },
  sesamo: { it: "Sesamo", en: "Sesame", de: "Sesam", pl: "Sezam", sk: "Sezam", cs: "Sezam" },
  solfiti: {
    it: "Solfiti",
    en: "Sulphites",
    de: "Sulfite",
    pl: "Siarczyny",
    sk: "Siričitany",
    cs: "Siřičitany",
  },
  lupini: { it: "Lupini", en: "Lupin", de: "Lupinen", pl: "Łubin", sk: "Vlčí bôb", cs: "Vlčí bob" },
  molluschi: {
    it: "Molluschi",
    en: "Molluscs",
    de: "Weichtiere",
    pl: "Mięczaki",
    sk: "Mäkkýše",
    cs: "Měkkýši",
  },
};

/**
 * !!! DA VERIFICARE CON IL TITOLARE PRIMA DI METTERLI ONLINE !!!
 * Bozza ricavata solo dagli ingredienti scritti nel menu: non tiene conto di impasti, salse,
 * salumi (che possono contenere latte, soia, solfiti…), fritture e contaminazioni.
 * Finché è false, il sito non mostra gli allergeni.
 */
export const allergensVerified = false;

const P: Allergen[] = ["glutine", "latte"]; // impasto + mozzarella

/** Allergeni per piatto (id del menu). Un piatto non elencato non mostra allergeni. */
export const allergensById: Record<string, Allergen[]> = {
  // Pizze
  margherita: P,
  calabrese: P,
  "panna-prosciutto-mais": P,
  diavola: P,
  "salamino-piccante": P,
  prosciutto: P,
  viennese: P,
  "braccio-di-ferro": P,
  napoli: [...P, "pesce"],
  gorgonzola: P,
  crudo: P,
  speck: P,
  bufalina: P,
  romana: [...P, "pesce"],
  "porcini-grana": P,
  tonno: [...P, "pesce"],
  "tonno-cipolla": [...P, "pesce"],
  "prosciutto-funghi": P,
  "radicchio-taleggio": P,
  saporita: P,
  bacon: P,
  "gamberi-rucola": ["glutine", "crostacei", "latte"],
  capricciosa: P,
  verdura: P,
  montanara: P,
  forte: P,
  "quattro-formaggi": P,
  "nord-est": P,
  "lo-sfizio": P,
  nizzarda: P,
  parmigiana: P,
  caprese: P,
  trevigiana: P,
  primavera: P,
  "provola-speck": P,
  pugliese: P,
  siciliana: P,
  mia: P,
  trentina: P,
  sostanziosa: P,
  rustica: P,
  norvegese: [...P, "pesce"],
  julia: P,
  bomba: ["glutine", "uova", "latte"],
  noci: [...P, "fruttaGuscio"],
  bianca: P,
  "monte-baldo": P,
  carbonara: ["glutine", "uova", "latte"],
  "patate-fritte": P,
  iliria: P,
  horror: P,
  dragonball: P,
  kebab: P,
  odeta: P,
  "mazinga-zeta": [...P, "pesce"],
  "senza-glutine": ["latte"],

  // Primi
  "spaghetti-pomodoro": ["glutine"],
  "spaghetti-bolognese": ["glutine", "sedano"],
  "spaghetti-aglio-olio": ["glutine"],
  "spaghetti-carbonara": ["glutine", "uova", "latte"],
  "penne-pomodoro": ["glutine"],
  "penne-bolognese": ["glutine", "sedano"],
  "penne-arrabbiata": ["glutine"],
  "tortellini-bolognese": ["glutine", "uova", "latte", "sedano"],
  "tortellini-ricotta-spinaci": ["glutine", "uova", "latte"],
  "tortellini-panna-prosciutto": ["glutine", "uova", "latte"],
  lasagne: ["glutine", "uova", "latte", "sedano"],
  tagliatelle: ["glutine", "uova"],
  "pasta-burro": ["glutine", "latte"],
  "pasta-pesto": ["glutine", "uova", "latte", "fruttaGuscio"],
  "penne-salmone": ["glutine", "pesce"],
  "pasta-burro-salvia": ["glutine", "uova", "latte"],

  // Insalate e antipasti
  "affettato-misto": ["latte"],

  // Piadine
  "piadina-bresaola": ["glutine", "latte"],
  "piadina-cotto-funghi": ["glutine", "latte"],
  "piadina-speck-provola": ["glutine", "latte"],
  "piadina-crudo-mozzarella": ["glutine", "latte"],
  "piadina-cotto-edamer": ["glutine", "latte"],
  "piadina-crudo-taleggio": ["glutine", "latte"],
  "piadina-crudo": ["glutine"],
  "piadina-cotto-carciofi": ["glutine", "latte"],
  "piadina-nutella": ["glutine", "latte", "fruttaGuscio", "soia"],
  "piadina-speck-gorgonzola": ["glutine", "latte"],

  // Extra
  "panino-kebab": ["glutine", "uova"],
  "piadina-kebab": ["glutine", "uova"],
  "panini-farciti": ["glutine"],
  toast: ["glutine", "latte"],
  "cotoletta-patate": ["glutine", "uova"],
  "trancio-margherita": P,
  "trancio-farcito": P,
};

export function allergensOf(id: string): Allergen[] {
  return allergensById[id] ?? [];
}
