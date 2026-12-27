"use client";

import Link from "next/link";
import { Fragment, useMemo, useState, useSyncExternalStore } from "react";
import { CalendarX, Clock, Lock, Plus, Printer, QrCode, Save, Trash2, UtensilsCrossed } from "lucide-react";
import type { GestioneData } from "@/data/gestione";
import type { DayKey, Season, TimeSlot } from "@/data/site";
import { LogoMark } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import styles from "./Gestione.module.scss";

interface Category {
  id: string;
  title: string;
  items: { id: string; name: string; price: number | null }[];
}

interface Props {
  initial: GestioneData;
  categories: Category[];
  configured: boolean;
  qr: {
    menu: { url: string; label: string; svg: string; file: string };
    review: { url: string; svg: string; file: string } | null;
  };
  phone: string;
}

type Tab = "chiusure" | "orari" | "menu" | "qr";

const TABS: { id: Tab; label: string; icon: typeof Clock }[] = [
  { id: "chiusure", label: "Chiusure", icon: CalendarX },
  { id: "orari", label: "Orari", icon: Clock },
  { id: "menu", label: "Prezzi e piatti", icon: UtensilsCrossed },
  { id: "qr", label: "QR code", icon: QrCode },
];

const DAYS: { key: DayKey; label: string }[] = [
  { key: "mon", label: "Lunedì" },
  { key: "tue", label: "Martedì" },
  { key: "wed", label: "Mercoledì" },
  { key: "thu", label: "Giovedì" },
  { key: "fri", label: "Venerdì" },
  { key: "sat", label: "Sabato" },
  { key: "sun", label: "Domenica" },
];

const SEASONS: { key: Season; label: string }[] = [
  { key: "winter", label: "Orario invernale (ottobre–marzo)" },
  { key: "summer", label: "Orario estivo (aprile–settembre)" },
];

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
const noop = () => () => {};
const euro = (n: number) => n.toFixed(2).replace(".", ",");

type Status = { kind: "idle" } | { kind: "saving" } | { kind: "ok" | "error" | "demo"; text: string };

export function Gestione({ initial, categories, configured, qr, phone }: Props) {
  const [tab, setTab] = useState<Tab>("chiusure");
  const [data, setData] = useState<GestioneData>(() => structuredClone(initial));
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const changed = useMemo(() => JSON.stringify(data) !== JSON.stringify(initial), [data, initial]);
  const update = (fn: (d: GestioneData) => void) =>
    setData((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

  async function save() {
    if (!configured) {
      setStatus({
        kind: "demo",
        text: "Questa è la versione di prova: le modifiche non vengono salvate. Quando la attiviamo, da qui il sito si aggiorna in 1–2 minuti.",
      });
      return;
    }
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/gestione", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, data }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Salvataggio non riuscito");
      setStatus({ kind: "ok", text: "Salvato! Il sito si aggiorna da solo entro 1–2 minuti." });
    } catch (e) {
      setStatus({ kind: "error", text: e instanceof Error ? e.message : "Salvataggio non riuscito" });
    }
  }

  return (
    <div className={styles.page}>
      <header className={`${styles.top} ${styles.noPrint}`}>
        <div className={styles.brand}>
          <LogoMark className={styles.mark} />
          <div>
            <strong>Gestione del sito</strong>
            <span>Lo Sfizio · Dro</span>
          </div>
        </div>
        <Link href="/" className={styles.back}>
          Vai al sito
        </Link>
      </header>

      {!configured && (
        <p className={`${styles.demo} ${styles.noPrint}`}>
          <strong>Versione di prova.</strong> Puoi provare tutto, ma le modifiche non vengono salvate.
        </p>
      )}

      <nav className={`${styles.tabs} ${styles.noPrint}`} aria-label="Sezioni">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            <Icon aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>

      <main className={styles.main}>
        {tab === "chiusure" && <Closures data={data} update={update} />}
        {tab === "orari" && <Hours data={data} update={update} />}
        {tab === "menu" && <MenuEditor data={data} update={update} categories={categories} />}
        {tab === "qr" && <QrCards qr={qr} phone={phone} />}
      </main>

      {tab !== "qr" && (
        <footer className={`${styles.saveBar} ${styles.noPrint}`}>
          {configured && (
            <label className={styles.password}>
              <Lock aria-hidden="true" />
              <span className="sr-only">Password</span>
              <input
                type="password"
                placeholder="Password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          <div className={styles.saveRow}>
            {status.kind !== "idle" && status.kind !== "saving" && (
              <p className={styles.status} data-kind={status.kind} role="status">
                {status.text}
              </p>
            )}
            {status.kind === "idle" && (
              <p className={styles.status}>{changed ? "Hai modifiche da salvare." : "Nessuna modifica."}</p>
            )}
            <Button
              type="button"
              icon={<Save />}
              onClick={save}
              disabled={!changed || status.kind === "saving" || (configured && !password)}
            >
              {status.kind === "saving" ? "Salvo…" : "Salva e pubblica"}
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}

type Editor = { data: GestioneData; update: (fn: (d: GestioneData) => void) => void };

function Closures({ data, update }: Editor) {
  // Data di oggi solo nel browser (la pagina è preparata in anticipo sul server)
  const now = useSyncExternalStore(noop, today, () => "");
  return (
    <section className={styles.card}>
      <h1>Chiusure straordinarie</h1>
      <p className={styles.help}>
        Ferie, lavori, giorni di festa. Durante la chiusura il sito mostra un avviso e il giorno in cui
        riaprite. Finita la chiusura, l&apos;avviso sparisce da solo.
      </p>
      {data.closures.length === 0 && <p className={styles.empty}>Nessuna chiusura in programma.</p>}
      <ul className={styles.closures}>
        {data.closures.map((c, i) => (
          <li key={i} data-past={c.to < now ? "" : undefined}>
            <label>
              Dal
              <input
                type="date"
                value={c.from}
                onChange={(e) =>
                  update((d) => {
                    d.closures[i].from = e.target.value;
                    if (d.closures[i].to < e.target.value) d.closures[i].to = e.target.value;
                  })
                }
              />
            </label>
            <label>
              Al (compreso)
              <input
                type="date"
                value={c.to}
                min={c.from}
                onChange={(e) => update((d) => void (d.closures[i].to = e.target.value))}
              />
            </label>
            {c.to < now && <span className={styles.pastTag}>Già finita</span>}
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Togli questa chiusura"
              onClick={() => update((d) => void d.closures.splice(i, 1))}
            >
              <Trash2 />
            </button>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="secondary"
        icon={<Plus />}
        onClick={() => update((d) => void d.closures.push({ from: today(), to: today() }))}
      >
        Aggiungi una chiusura
      </Button>
    </section>
  );
}

function Hours({ data, update }: Editor) {
  const setSlot = (s: Season, day: DayKey, i: number, field: keyof TimeSlot, value: string) =>
    update((d) => void (d.hours[s][day][i][field] = value));

  return (
    <>
      {SEASONS.map(({ key: s, label }) => (
        <section key={s} className={styles.card}>
          <h1>{label}</h1>
          <p className={styles.help}>
            Togli la spunta &quot;Aperto&quot; per i giorni di chiusura settimanale.
          </p>
          <div className={styles.week}>
            {DAYS.map(({ key: day, label: dayLabel }) => {
              const slots = data.hours[s][day];
              const open = slots.length > 0;
              return (
                <div key={day} className={styles.day}>
                  <div className={styles.dayHead}>
                    <strong>{dayLabel}</strong>
                    <label className={styles.check}>
                      <input
                        type="checkbox"
                        checked={open}
                        onChange={(e) =>
                          update(
                            (d) =>
                              void (d.hours[s][day] = e.target.checked
                                ? [{ open: "11:30", close: "22:30" }]
                                : []),
                          )
                        }
                      />
                      Aperto
                    </label>
                  </div>
                  {open ? (
                    <div className={styles.slots}>
                      {slots.map((sl, i) => (
                        <div key={i} className={styles.slot}>
                          <input
                            type="time"
                            aria-label={`${dayLabel}, apertura`}
                            value={sl.open}
                            onChange={(e) => setSlot(s, day, i, "open", e.target.value)}
                          />
                          <span>–</span>
                          <input
                            type="time"
                            aria-label={`${dayLabel}, chiusura`}
                            value={sl.close}
                            onChange={(e) => setSlot(s, day, i, "close", e.target.value)}
                          />
                          {slots.length > 1 && (
                            <button
                              type="button"
                              className={styles.iconBtn}
                              aria-label="Togli questa fascia"
                              onClick={() => update((d) => void d.hours[s][day].splice(i, 1))}
                            >
                              <Trash2 />
                            </button>
                          )}
                        </div>
                      ))}
                      {slots.length < 2 && (
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() =>
                            update((d) => {
                              d.hours[s][day] = [
                                { open: "11:30", close: "14:00" },
                                { open: "17:30", close: "22:30" },
                              ];
                            })
                          }
                        >
                          + Pausa a pranzo (due fasce)
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className={styles.closed}>Chiuso</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

function MenuEditor({ data, update, categories }: Editor & { categories: Category[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const priceOf = (id: string, base: number | null) => (id in data.prices ? data.prices[id] : base);

  function setPrice(id: string, base: number | null, raw: string) {
    const value = raw.trim() === "" ? null : Math.round(Number(raw.replace(",", ".")) * 100) / 100;
    if (value !== null && !Number.isFinite(value)) return;
    update((d) => {
      if (value === base) delete d.prices[id];
      else d.prices[id] = value;
    });
  }

  return (
    <section className={styles.card}>
      <h1>Prezzi e piatti</h1>
      <p className={styles.help}>
        Cambia un prezzo o togli la spunta a un piatto che non fate più o che oggi non c&apos;è: sparisce dal
        menu del sito. Prezzo vuoto = &quot;Prezzo su richiesta&quot;.
      </p>
      <input
        type="search"
        className={styles.search}
        placeholder="Cerca un piatto…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {categories.map((c) => {
        const items = c.items.filter((i) => !q || i.name.toLowerCase().includes(q));
        if (!items.length) return null;
        return (
          <div key={c.id} className={styles.category}>
            <h2>{c.title}</h2>
            <ul>
              {items.map((i) => {
                const price = priceOf(i.id, i.price);
                const available = !data.unavailable.includes(i.id);
                const edited = i.id in data.prices;
                return (
                  <li key={i.id} data-off={available ? undefined : ""}>
                    <label className={styles.check}>
                      <input
                        type="checkbox"
                        checked={available}
                        onChange={(e) =>
                          update((d) => {
                            d.unavailable = e.target.checked
                              ? d.unavailable.filter((x) => x !== i.id)
                              : [...d.unavailable, i.id];
                          })
                        }
                      />
                      <span className="sr-only">Disponibile:</span>
                    </label>
                    <span className={styles.dish}>{i.name}</span>
                    {edited && i.price !== null && <s className={styles.old}>{euro(i.price)}</s>}
                    <label className={styles.price}>
                      <span className="sr-only">Prezzo di {i.name}</span>
                      <input
                        key={`${i.id}-${price}`}
                        type="text"
                        inputMode="decimal"
                        defaultValue={price === null ? "" : euro(price)}
                        placeholder="su richiesta"
                        onBlur={(e) => setPrice(i.id, i.price, e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      />
                      €
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

function QrCards({ qr, phone }: Pick<Props, "qr" | "phone">) {
  const download = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return (
    <>
      <section className={`${styles.card} ${styles.noPrint}`}>
        <h1>QR code da stampare</h1>
        <p className={styles.help}>
          Il QR del menu apre il sito nella lingua del telefono del cliente. &quot;Stampa i cartelli&quot;
          prepara un foglio A4 con 4 cartelli da ritagliare (2 menu e 2 recensione). Oppure scarica solo il
          codice per volantini, cartoni o adesivi.
        </p>
        <div className={styles.qrActions}>
          <Button type="button" icon={<Printer />} onClick={() => window.print()}>
            Stampa i cartelli
          </Button>
          <Button href={download(qr.menu.file)} variant="secondary" download="lo-sfizio-qr-menu.svg">
            Scarica QR menu
          </Button>
          {qr.review && (
            <Button
              href={download(qr.review.file)}
              variant="secondary"
              download="lo-sfizio-qr-recensione.svg"
            >
              Scarica QR recensione
            </Button>
          )}
        </div>
      </section>

      <div className={styles.sheets}>
        {/* Sullo schermo un cartello per tipo; in stampa due copie di ciascuno (4 per foglio A4) */}
        {[0, 1].map((copy) => (
          <Fragment key={copy}>
            <MenuSheet qr={qr.menu} phone={phone} copy={copy} />
            {qr.review && <ReviewSheet svg={qr.review.svg} copy={copy} />}
          </Fragment>
        ))}
      </div>
    </>
  );
}

function SheetBrand() {
  return (
    <div className={styles.sheetBrand}>
      <LogoMark className={styles.sheetMark} />
      <div>
        <strong>Lo Sfizio</strong>
        <span>Pizzeria · Dro</span>
      </div>
    </div>
  );
}

function MenuSheet({ qr, phone, copy }: { qr: Props["qr"]["menu"]; phone: string; copy: number }) {
  return (
    <article className={styles.sheet} data-copy={copy || undefined}>
      <SheetBrand />
      <h2>
        Il nostro menu
        <small>Our menu · Speisekarte</small>
      </h2>
      <div className={styles.qr} dangerouslySetInnerHTML={{ __html: qr.svg }} />
      <p className={styles.scan}>
        Inquadra con la fotocamera
        <small>Scan with your camera · Mit der Kamera scannen</small>
      </p>
      <p className={styles.url}>{qr.label}</p>
      <p className={styles.phone}>Asporto · Takeaway · {phone}</p>
    </article>
  );
}

function ReviewSheet({ svg, copy }: { svg: string; copy: number }) {
  return (
    <article className={styles.sheet} data-copy={copy || undefined}>
      <SheetBrand />
      <h2>
        Ti è piaciuta?
        <small>Did you enjoy it? · Hat es geschmeckt?</small>
      </h2>
      <div className={styles.qr} dangerouslySetInnerHTML={{ __html: svg }} />
      <p className={styles.scan}>
        Lasciaci una recensione su Google
        <small>Leave us a review · Gib uns eine Bewertung</small>
      </p>
      <p className={styles.stars} aria-hidden="true">
        ★★★★★
      </p>
    </article>
  );
}
