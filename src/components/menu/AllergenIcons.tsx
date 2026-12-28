"use client";

import {
  Bean,
  Carrot,
  Droplet,
  Egg,
  Fish,
  Flower,
  Milk,
  Nut,
  Shell,
  Shrimp,
  Sprout,
  Wheat,
  Wine,
  type LucideIcon,
} from "lucide-react";
import { allergenKeys, allergenNames, type Allergen } from "@/data/allergens";
import { useLiveData } from "@/components/providers/LiveDataProvider";
import { useI18n } from "@/i18n/I18nProvider";
import styles from "./AllergenIcons.module.scss";

export const allergenIcon: Record<Allergen, LucideIcon> = {
  glutine: Wheat,
  crostacei: Shrimp,
  uova: Egg,
  pesce: Fish,
  arachidi: Bean,
  soia: Bean,
  latte: Milk,
  fruttaGuscio: Nut,
  sedano: Carrot,
  senape: Droplet,
  sesamo: Sprout,
  solfiti: Wine,
  lupini: Flower,
  molluschi: Shell,
};

/** Icone degli allergeni di un piatto, con il nome scritto accanto (leggibile anche sul telefono). */
export function AllergenIcons({ list }: { list: Allergen[] }) {
  const { locale, dict } = useI18n();
  if (!list.length) return null;
  return (
    <p className={styles.list}>
      <span className="sr-only">{dict.menuPage.allergens.label}: </span>
      {list.map((a, i) => {
        const Icon = allergenIcon[a];
        return (
          <span key={a} className={styles.item}>
            <Icon aria-hidden="true" />
            {allergenNames[a][locale]}
            {i < list.length - 1 && <span className="sr-only">, </span>}
          </span>
        );
      })}
    </p>
  );
}

/** Legenda con tutti i 14 allergeni di legge. Compare solo dopo che il titolare li ha controllati. */
export function AllergenLegend() {
  const { locale, dict } = useI18n();
  const t = dict.menuPage.allergens;
  const { allergensVerified } = useLiveData();
  if (!allergensVerified) return null;
  return (
    <section className={styles.legend} aria-labelledby="allergeni">
      <h2 id="allergeni">{t.label}</h2>
      <p>{t.legend}</p>
      <ul>
        {allergenKeys.map((a) => {
          const Icon = allergenIcon[a];
          return (
            <li key={a} className={styles.item}>
              <Icon aria-hidden="true" />
              {allergenNames[a][locale]}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
