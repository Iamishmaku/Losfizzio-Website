"use client";

import { Fragment, useMemo, useState, useSyncExternalStore } from "react";
import {
  CalendarX,
  Clock,
  Handshake,
  LogOut,
  Plus,
  Printer,
  QrCode,
  Save,
  Settings,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { allergenKeys, allergenNames } from "@/data/allergens";
import { localLiveData, type LiveData } from "@/data/live";
import type { PartnerRow } from "@/data/partner-cards";
import { partners } from "@/data/partners";
import { site } from "@/data/site";
import type { DayKey, Season, TimeSlot } from "@/data/site";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { supabaseConfigured } from "@/lib/supabase-config";
import { LogoMark } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Access } from "./Access";
import { PartnerArea, PartnerCards } from "./PartnerCards";
import { ConfirmDialog } from "./ConfirmDialog";
import { DishForm, type DishValues } from "./DishForm";
import { Security } from "./Security";
import styles from "./Gestione.module.scss";

interface Category {
  id: string;
  title: string;
  items: { id: string; name: string }[];
}

interface Props {
  categories: Category[];
  qr: {
    menu: { url: string; label: string; svg: string };
    review: { url: string; svg: string } | null;
  };
  phone: string;
}

type Tab = "chiusure" | "orari" | "menu" | "partner" | "qr" | "impostazioni";

const TABS: { id: Tab; label: string; icon: typeof Clock }[] = [
  { id: "chiusure", label: "Chiusure", icon: CalendarX },
  { id: "orari", label: "Orari", icon: Clock },
  { id: "menu", label: "Prezzi e piatti", icon: UtensilsCrossed },
  { id: "partner", label: "Partner", icon: Handshake },
  { id: "qr", label: "QR code", icon: QrCode },
  { id: "impostazioni", label: "Impostazioni", icon: Settings },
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

/** Con il database collegato serve l'accesso; senza, la pagina è una prova che non salva niente. */
export function Gestione({
  demo,
  demoCards,
  ...props
}: Props & { demo?: LiveData; demoCards?: PartnerRow[] | null }) {
  if (demo || !supabaseConfigured)
    return (
      <Panel
        {...props}
        initial={demo ?? localLiveData()}
        cards={demoCards === undefined ? [] : demoCards}
        email={null}
      />
    );
  return (
    <Access>
      {(session, email) =>
        session.role === "partner" ? (
          <PartnerArea email={email} ids={session.ids} rows={session.cards} />
        ) : (
          <Panel {...props} initial={session.data} cards={session.cards} email={email} />
        )
      }
    </Access>
  );
}

function Panel({
  initial,
  cards: initialCards,
  email,
  categories,
  qr,
  phone,
}: Props & { initial: LiveData; cards: PartnerRow[] | null; email: string | null }) {
  const [tab, setTab] = useState<Tab>("chiusure");
  const [saved, setSaved] = useState<LiveData>(initial);
  const [data, setData] = useState<LiveData>(initial);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const changed = useMemo(() => JSON.stringify(data) !== JSON.stringify(saved), [data, saved]);
  const update = (fn: (d: LiveData) => void) => {
    setStatus({ kind: "idle" });
    setData((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  };

  async function save() {
    if (email === null) {
      setStatus({
        kind: "demo",
        text: "Questa è una dimostrazione: non viene salvato niente e il sito non cambia.",
      });
      return;
    }
    setStatus({ kind: "saving" });
    try {
      const { data: auth } = await supabaseBrowser().auth.getSession();
      const res = await fetch("/api/gestione", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({ data }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Salvataggio non riuscito");
      setSaved(data);
      setStatus({ kind: "ok", text: "Salvato! Il sito è aggiornato: ricaricalo per vedere le modifiche." });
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
            <span>{email ?? "Lo Sfizio · Dro"}</span>
          </div>
        </div>
        <div className={styles.topLinks}>
          <a href={site.url} className={styles.back}>
            Vai al sito
          </a>
          {email !== null && (
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Esci"
              title="Esci"
              onClick={() => void supabaseBrowser().auth.signOut()}
            >
              <LogOut />
            </button>
          )}
        </div>
      </header>

      {email === null && (
        <p className={`${styles.demo} ${styles.noPrint}`}>
          <strong>Dimostrazione.</strong> Puoi provare tutto: non viene salvato niente e il sito non cambia.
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
        {tab === "menu" && <MenuEditor data={data} saved={saved} update={update} categories={categories} />}
        {/* Resta montata (solo nascosta): così cambiando sezione non si perde quello che si sta scrivendo */}
        <div hidden={tab !== "partner"} className={styles.partnerList}>
          <PartnerCards rows={initialCards} ids={partners.map((p) => p.id)} admin demo={email === null} />
        </div>
        {tab === "qr" && <QrCards qr={qr} phone={phone} />}
        {tab === "impostazioni" && <Security email={email} />}
      </main>

      {tab !== "qr" && tab !== "partner" && tab !== "impostazioni" && (
        <footer className={`${styles.saveBar} ${styles.noPrint}`}>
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
              disabled={!changed || status.kind === "saving"}
            >
              {status.kind === "saving" ? "Salvo…" : "Salva e pubblica"}
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}

type Editor = { data: LiveData; update: (fn: (d: LiveData) => void) => void };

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

function MenuEditor({
  data,
  saved,
  update,
  categories,
}: Editor & { saved: LiveData; categories: Category[] }) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  // "new" = sto aggiungendo un piatto, un id = lo sto modificando
  const [editing, setEditing] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const titles = Object.fromEntries(categories.map((c) => [c.id, c.title]));
  const edited = data.dishes.find((d) => d.id === editing);

  function saveDish({ dish, price, allergens }: DishValues) {
    update((d) => {
      const at = d.dishes.findIndex((x) => x.id === dish.id);
      if (at >= 0) d.dishes[at] = dish;
      else {
        d.dishes.push(dish);
        // senza prezzo parte nascosto: si accende con la spunta quando è pronto
        if (price === null) d.unavailable.push(dish.id);
      }
      d.prices[dish.id] = price;
      d.allergens[dish.id] = allergens;
    });
    setEditing(null);
  }

  // Piatto in attesa di conferma per l'eliminazione
  const [asking, setAsking] = useState<{ id: string; name: string } | null>(null);

  /** Mostra o nasconde un piatto sul sito. */
  function setVisible(id: string, visible: boolean) {
    update((d) => {
      d.unavailable = d.unavailable.filter((x) => x !== id);
      if (!visible) d.unavailable.push(id);
    });
  }

  /** Cancella del tutto un piatto aggiunto dal gestionale. */
  function removeDish(id: string) {
    update((d) => {
      d.dishes = d.dishes.filter((x) => x.id !== id);
      d.unavailable = d.unavailable.filter((x) => x !== id);
      delete d.prices[id];
      delete d.allergens[id];
    });
    if (editing === id) setEditing(null);
    setAsking(null);
  }

  function setPrice(id: string, input: HTMLInputElement) {
    const raw = input.value.trim();
    const current = data.prices[id];
    const value = raw === "" ? null : Math.round(Number(raw.replace(",", ".")) * 100) / 100;
    if (value !== null && !(value >= 0 && value <= 500)) {
      input.value = current === null ? "" : euro(current); // non è un prezzo: torna quello di prima
      return;
    }
    if (value !== current) update((d) => void (d.prices[id] = value));
    else input.value = value === null ? "" : euro(value);
  }

  return (
    <section className={styles.card}>
      <h1>Prezzi e piatti</h1>
      <p className={styles.help}>
        La spunta a sinistra decide se il piatto si vede sul sito. Cambia i prezzi (vuoto = &quot;Prezzo su
        richiesta&quot;) e gli allergeni, poi salva.
      </p>
      {!data.dishesReady ? (
        <p className={styles.notice}>
          Per <strong>aggiungere piatti nuovi</strong> serve un aggiornamento del database: esegui di nuovo il
          file <code>schema.sql</code> in Supabase → SQL Editor, poi ricarica questa pagina.
        </p>
      ) : editing === null ? (
        <Button type="button" icon={<Plus />} onClick={() => setEditing("new")}>
          Aggiungi un piatto
        </Button>
      ) : (
        <DishForm
          key={editing}
          initial={
            edited
              ? {
                  dish: edited,
                  price: data.prices[edited.id] ?? null,
                  allergens: data.allergens[edited.id] ?? [],
                }
              : null
          }
          categoryTitles={titles}
          onSubmit={saveDish}
          onCancel={() => setEditing(null)}
        />
      )}
      <label className={styles.verified}>
        <input
          type="checkbox"
          checked={data.allergensVerified}
          onChange={(e) => update((d) => void (d.allergensVerified = e.target.checked))}
        />
        Ho controllato gli allergeni di tutti i piatti: mostrali sul sito (finché non spunti, restano
        nascosti)
      </label>
      <input
        type="search"
        className={styles.search}
        aria-label="Cerca un piatto"
        placeholder="Cerca un piatto…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {categories.map((c) => {
        const added = data.dishes.filter((d) => d.category === c.id);
        const items = [...c.items, ...added.map((d) => ({ id: d.id, name: d.name }))].filter(
          (i) => !q || i.name.toLowerCase().includes(q),
        );
        if (!items.length) return null;
        return (
          <div key={c.id} className={styles.category}>
            <h2>{c.title}</h2>
            <ul>
              {items.map((i) => {
                const price = data.prices[i.id];
                const before = saved.prices[i.id];
                const allergens = data.allergens[i.id] ?? [];
                const open = openId === i.id;
                const custom = added.some((d) => d.id === i.id);
                const visible = !data.unavailable.includes(i.id);
                return (
                  <li key={i.id} data-off={visible ? undefined : ""}>
                    <label className={styles.check}>
                      <input
                        type="checkbox"
                        checked={visible}
                        aria-label={`${i.name}: visibile sul sito`}
                        onChange={(e) => setVisible(i.id, e.target.checked)}
                      />
                    </label>
                    <div className={styles.dish}>
                      <span>{i.name}</span>
                      {!visible && <small className={styles.hidden}>Nascosto dal sito</small>}
                      <div className={styles.dishLinks}>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          aria-expanded={open}
                          onClick={() => setOpenId(open ? null : i.id)}
                        >
                          Allergeni ({allergens.length})
                        </button>
                        {custom && (
                          <>
                            <button
                              type="button"
                              className={styles.linkBtn}
                              aria-label={`Modifica ${i.name}`}
                              onClick={() => {
                                setEditing(i.id);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                            >
                              Modifica
                            </button>
                            <button
                              type="button"
                              className={styles.linkBtn}
                              aria-label={`Elimina ${i.name}`}
                              onClick={() => setAsking({ id: i.id, name: i.name })}
                            >
                              Elimina
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {price !== before && before != null && <s className={styles.old}>{euro(before)}</s>}
                    <label className={styles.price}>
                      <input
                        key={`${i.id}-${price}`}
                        type="text"
                        inputMode="decimal"
                        aria-label={`Prezzo di ${i.name}`}
                        defaultValue={price === null ? "" : euro(price)}
                        placeholder="su richiesta"
                        onBlur={(e) => setPrice(i.id, e.currentTarget)}
                        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      />
                      €
                    </label>
                    {open && (
                      <div className={styles.allergens} role="group" aria-label={`Allergeni di ${i.name}`}>
                        {allergenKeys.map((a) => (
                          <label key={a} className={styles.check}>
                            <input
                              type="checkbox"
                              checked={allergens.includes(a)}
                              onChange={(e) =>
                                update((d) => {
                                  const list = d.allergens[i.id] ?? [];
                                  d.allergens[i.id] = allergenKeys.filter((k) =>
                                    k === a ? e.target.checked : list.includes(k),
                                  );
                                })
                              }
                            />
                            {allergenNames[a].it}
                          </label>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {asking && (
        <ConfirmDialog
          title={`Eliminare "${asking.name}"?`}
          message="Il piatto viene cancellato per sempre. Sparisce dal sito quando salvi. Se vuoi solo nasconderlo, togli la spunta."
          onConfirm={() => removeDish(asking.id)}
          onCancel={() => setAsking(null)}
        />
      )}
    </section>
  );
}

function QrCards({ qr, phone }: Pick<Props, "qr" | "phone">) {
  return (
    <>
      <section className={`${styles.card} ${styles.noPrint}`}>
        <h1>QR code da stampare</h1>
        <p className={styles.help}>
          Il QR del menu apre il sito nella lingua del telefono del cliente. Si scaricano in PDF: il singolo
          cartello (formato A6) da mandare a chi stampa, oppure un foglio A4 con 4 cartelli da ritagliare.
        </p>
        <div className={styles.qrActions}>
          <Button type="button" icon={<Printer />} onClick={() => window.print()}>
            Stampa i cartelli
          </Button>
          <Button href="/images/qr/cartelli-a4.pdf" variant="secondary" download="lo-sfizio-cartelli.pdf">
            Scarica i 4 cartelli (PDF)
          </Button>
          <Button
            href="/images/qr/cartello-menu.pdf"
            variant="secondary"
            download="lo-sfizio-cartello-menu.pdf"
          >
            Scarica cartello menu (PDF)
          </Button>
          {qr.review && (
            <Button
              href="/images/qr/cartello-recensione.pdf"
              variant="secondary"
              download="lo-sfizio-cartello-recensione.pdf"
            >
              Scarica cartello recensione (PDF)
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
