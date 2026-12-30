"use client";

import { useState, type FormEvent } from "react";
import { Check, Plus } from "lucide-react";
import { allergenKeys, allergenNames, type Allergen } from "@/data/allergens";
import {
  dishCategories,
  dishToMenuItem,
  newDishId,
  suggestFor,
  type CustomDish,
  type DishCategory,
} from "@/data/dishes";
import { ingredients, ingredientsByCategory } from "@/data/ingredients";
import { Button } from "@/components/ui/Button";
import styles from "./Gestione.module.scss";

export interface DishValues {
  dish: CustomDish;
  price: number | null;
  allergens: Allergen[];
}

interface Props {
  /** Piatto da modificare; null = nuovo piatto. */
  initial: DishValues | null;
  categoryTitles: Record<string, string>;
  onSubmit: (values: DishValues) => void;
  onCancel: () => void;
}

const ALL = Object.keys(ingredients);

const EXAMPLES: Record<DishCategory, string> = {
  pizze: "es. Tirolese",
  primi: "es. Spaghetti allo scoglio",
  insalate: "es. Insalata greca",
  piadine: "es. Piadina rustica",
  extra: "es. Panino con cotoletta",
};

export function DishForm({ initial, categoryTitles, onSubmit, onCancel }: Props) {
  const [category, setCategory] = useState<DishCategory>(initial?.dish.category ?? "pizze");
  const [name, setName] = useState(initial?.dish.name ?? "");
  const [chosen, setChosen] = useState<string[]>(initial?.dish.ingredients ?? []);
  const [extra, setExtra] = useState(initial?.dish.extra ?? "");
  const [price, setPrice] = useState(initial?.price?.toFixed(2).replace(".", ",") ?? "");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  // null = segui la proposta automatica in base agli ingredienti
  const [allergens, setAllergens] = useState<Allergen[] | null>(initial?.allergens ?? null);
  const [vegetarian, setVegetarian] = useState<boolean | null>(initial?.dish.vegetarian ?? null);
  const [spicy, setSpicy] = useState<boolean | null>(initial?.dish.spicy ?? null);

  const suggested = suggestFor(category, chosen);
  const shown = {
    allergens: allergens ?? suggested.allergens,
    vegetarian: vegetarian ?? suggested.vegetarian,
    spicy: spicy ?? suggested.spicy,
  };
  const dish: CustomDish = {
    id: initial?.dish.id ?? "x-anteprima",
    category,
    name: name.trim(),
    ingredients: chosen,
    extra: extra.trim(),
    vegetarian: shown.vegetarian,
    spicy: shown.spicy,
  };
  const preview = dishToMenuItem(dish).description?.it;
  const q = query.trim().toLowerCase();
  // Senza ricerca: gli ingredienti della categoria (più quelli già scelti); cercando: tutti
  const listed = q
    ? ALL.filter((k) => ingredients[k].name.it.toLowerCase().includes(q) || chosen.includes(k))
    : [
        ...ingredientsByCategory[category],
        ...chosen.filter((k) => !ingredientsByCategory[category].includes(k)),
      ];

  function toggle(key: string) {
    setChosen((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const raw = price.trim();
    const value = raw === "" ? null : Math.round(Number(raw.replace(",", ".")) * 100) / 100;
    if (!dish.name) return setError("Scrivi il nome del piatto.");
    if (value !== null && !(value >= 0 && value <= 500)) return setError("Il prezzo non è valido.");
    if (chosen.length > 30) return setError("Al massimo 30 ingredienti.");
    onSubmit({
      dish: { ...dish, id: initial?.dish.id ?? newDishId(dish.name) },
      price: value,
      allergens: shown.allergens,
    });
  }

  return (
    <form className={styles.dishForm} onSubmit={submit} noValidate aria-label="Piatto">
      <h2>{initial ? `Modifica: ${initial.dish.name}` : "Nuovo piatto"}</h2>

      <div className={styles.fields}>
        <label>
          Dove va nel menu
          <select value={category} onChange={(e) => setCategory(e.target.value as DishCategory)}>
            {dishCategories.map((c) => (
              <option key={c} value={c}>
                {categoryTitles[c] ?? c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nome
          <input
            type="text"
            maxLength={60}
            placeholder={EXAMPLES[category]}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
          />
        </label>
        <label>
          Prezzo (€)
          <input
            type="text"
            inputMode="decimal"
            placeholder="senza prezzo: nascosto"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
      </div>

      <fieldset>
        <legend>Ingredienti ({chosen.length})</legend>
        <input
          type="search"
          aria-label="Cerca un ingrediente"
          placeholder="Cerca un ingrediente…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className={styles.chips}>
          {listed.map((key) => {
            const on = chosen.includes(key);
            return (
              <button key={key} type="button" aria-pressed={on} onClick={() => toggle(key)}>
                {on ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
                {ingredients[key].name.it}
              </button>
            );
          })}
        </div>
        <label>
          Altri ingredienti non in elenco (compaiono così in tutte le lingue)
          <input type="text" maxLength={200} value={extra} onChange={(e) => setExtra(e.target.value)} />
        </label>
        {preview && (
          <p className={styles.preview}>
            Nel menu: <strong>{preview}</strong>
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend>Allergeni (controllali: sono proposti dagli ingredienti)</legend>
        <div className={styles.allergens}>
          {allergenKeys.map((a) => (
            <label key={a} className={styles.check}>
              <input
                type="checkbox"
                checked={shown.allergens.includes(a)}
                onChange={(e) =>
                  setAllergens(
                    allergenKeys.filter((k) => (k === a ? e.target.checked : shown.allergens.includes(k))),
                  )
                }
              />
              {allergenNames[a].it}
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.flags}>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={shown.vegetarian}
            onChange={(e) => setVegetarian(e.target.checked)}
          />
          Vegetariano
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={shown.spicy} onChange={(e) => setSpicy(e.target.checked)} />
          Piccante
        </label>
      </div>

      {error && (
        <p className={styles.status} data-kind="error" role="alert">
          {error}
        </p>
      )}
      <div className={styles.formActions}>
        <Button type="submit" icon={<Check />}>
          {initial ? "Conferma le modifiche" : "Aggiungi al menu"}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Annulla
        </Button>
      </div>
    </form>
  );
}
