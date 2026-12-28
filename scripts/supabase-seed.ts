/**
 * Genera supabase/seed.sql con i dati attuali del sito (prezzi, allergeni, orari, chiusure).
 * Uso: npx tsx scripts/supabase-seed.ts > supabase/seed.sql
 */
import { baseMenu } from "../src/data/menu";
import { allergensOf } from "../src/data/allergens";
import { gestione } from "../src/data/gestione";

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const lines: string[] = [
  "-- Dati iniziali de Lo Sfizio (generato da scripts/supabase-seed.ts)",
  "begin;",
  "",
];

lines.push("insert into public.menu_items (id, price, available, allergens, sort) values");
const items = baseMenu.flatMap((c) => c.items);
lines.push(
  items
    .map((i, n) => {
      const price = i.id in gestione.prices ? gestione.prices[i.id] : (i.price ?? null);
      const allergens = `array[${allergensOf(i.id).map(q).join(", ")}]::text[]`;
      return `  (${q(i.id)}, ${price ?? "null"}, ${!gestione.unavailable.includes(i.id)}, ${allergens}, ${n})`;
    })
    .join(",\n") + "\non conflict (id) do nothing;",
);
lines.push("");

lines.push("insert into public.opening_hours (season, day, slots) values");
const hours: string[] = [];
for (const [season, week] of Object.entries(gestione.hours))
  for (const [day, slots] of Object.entries(week))
    hours.push(`  (${q(season)}, ${q(day)}, ${q(JSON.stringify(slots))}::jsonb)`);
lines.push(hours.join(",\n") + "\non conflict (season, day) do nothing;");
lines.push("");

if (gestione.closures.length) {
  lines.push("insert into public.closures (date_from, date_to) values");
  lines.push(gestione.closures.map((c) => `  (${q(c.from)}, ${q(c.to)})`).join(",\n") + ";");
  lines.push("");
}

lines.push(
  "insert into public.settings (id, allergens_verified) values (1, false) on conflict (id) do nothing;",
  "",
  "commit;",
);
console.log(lines.join("\n"));
