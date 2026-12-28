import { allergenKeys, type Allergen } from "./allergens";
import { ingredients } from "./ingredients";
import type { MenuItem } from "./menu";
import { locales, type Localized } from "@/i18n/config";

/** Piatti aggiunti dal gestionale (tabella custom_dishes di Supabase). */
export const dishCategories = ["pizze", "primi", "insalate", "piadine", "extra"] as const;
export type DishCategory = (typeof dishCategories)[number];

export interface CustomDish {
  /** Inizia sempre con "x-", così non si confonde con i piatti scritti nel codice. */
  id: string;
  category: DishCategory;
  name: string;
  /** Chiavi di src/data/ingredients.ts, nell'ordine in cui compaiono nel menu. */
  ingredients: string[];
  /** Altri ingredienti scritti a mano: compaiono uguali in tutte le lingue. */
  extra: string;
  vegetarian: boolean;
  spicy: boolean;
}

const ID = /^x-[a-z0-9-]{1,60}$/;

export function newDishId(name: string) {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `x-${slug || "piatto"}-${Math.random().toString(36).slice(2, 6)}`;
}

const capitalize = (s: string) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s);

export function dishToMenuItem(d: CustomDish): MenuItem {
  const known = d.ingredients.map((k) => ingredients[k]).filter(Boolean);
  const description = Object.fromEntries(
    locales.map((l) => [l, capitalize([...known.map((i) => i.name[l]), d.extra].filter(Boolean).join(", "))]),
  ) as Localized;
  return {
    id: d.id,
    name: Object.fromEntries(locales.map((l) => [l, d.name])) as Localized,
    ...(description.it ? { description } : {}),
    tags: [...(d.vegetarian ? (["vegetariana"] as const) : []), ...(d.spicy ? (["piccante"] as const) : [])],
    toppings: known.flatMap((i) => (i.topping ? [i.topping] : [])),
  };
}

/** Allergeni, vegetariano e piccante proposti in base agli ingredienti scelti. */
export function suggestFor(category: DishCategory, keys: string[]) {
  const known = keys.map((k) => ingredients[k]).filter(Boolean);
  const found = new Set<Allergen>(known.flatMap((i) => i.allergens ?? []));
  if (category === "pizze" || category === "piadine" || category === "primi") found.add("glutine");
  return {
    allergens: allergenKeys.filter((a) => found.has(a)),
    vegetarian: keys.length > 0 && !known.some((i) => i.meat || i.fish),
    spicy: known.some((i) => i.spicy),
  };
}

/** Controlla i piatti aggiunti che arrivano dalla pagina /gestionale. */
export function validateDishes(
  input: unknown,
): { ok: true; data: CustomDish[] } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error });
  if (!Array.isArray(input) || input.length > 200) return fail("Piatti aggiunti non validi");
  const dishes: CustomDish[] = [];
  for (const d of input as Partial<Record<keyof CustomDish, unknown>>[]) {
    const name = typeof d?.name === "string" ? d.name.trim() : "";
    if (!name || name.length > 60) return fail("Ogni piatto deve avere un nome (massimo 60 lettere)");
    if (typeof d.id !== "string" || !ID.test(d.id) || dishes.some((x) => x.id === d.id))
      return fail(`Piatto non valido: ${name}`);
    if (!(dishCategories as readonly unknown[]).includes(d.category))
      return fail(`Categoria non valida: ${name}`);
    if (
      !Array.isArray(d.ingredients) ||
      d.ingredients.length > 30 ||
      d.ingredients.some((k) => typeof k !== "string" || !Object.hasOwn(ingredients, k))
    )
      return fail(`Ingredienti non validi: ${name}`);
    const extra = typeof d.extra === "string" ? d.extra.trim() : "";
    if (extra.length > 200) return fail(`Troppo testo negli altri ingredienti: ${name}`);
    dishes.push({
      id: d.id,
      category: d.category as DishCategory,
      name,
      ingredients: [...new Set(d.ingredients as string[])],
      extra,
      vegetarian: d.vegetarian === true,
      spicy: d.spicy === true,
    });
  }
  return { ok: true, data: dishes };
}
