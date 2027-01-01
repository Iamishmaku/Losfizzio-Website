"use client";

import { useState, type FormEvent } from "react";
import { Handshake, LogOut, Save, Settings } from "lucide-react";
import {
  applyFields,
  baseFields,
  cleanFields,
  type PartnerFields,
  type PartnerRow,
} from "@/data/partner-cards";
import { partners, type Partner } from "@/data/partners";
import { site } from "@/data/site";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { LogoMark } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Security } from "./Security";
import styles from "./Gestione.module.scss";

interface Props {
  /** Schede salvate nel database; null = tabella non ancora creata. */
  rows: PartnerRow[] | null;
  /** Schede che si possono modificare. */
  ids: string[];
  /** L'amministratore può anche nascondere una scheda. */
  admin: boolean;
  /** Senza accesso (dimostrazione) non si salva niente. */
  demo: boolean;
}

export function PartnerCards({ rows, ids, admin, demo }: Props) {
  if (rows === null)
    return (
      <p className={styles.notice}>
        Per le schede dei partner serve un aggiornamento del database: esegui di nuovo il file{" "}
        <code>schema.sql</code> in Supabase → SQL Editor, poi ricarica questa pagina.
      </p>
    );
  return (
    <>
      {partners
        .filter((p) => ids.includes(p.id))
        .map((p) => (
          <PartnerForm
            key={p.id}
            partner={p}
            row={rows.find((r) => r.id === p.id)}
            admin={admin}
            demo={demo}
          />
        ))}
    </>
  );
}

const TRANSLATED = [
  { key: "description", label: "Descrizione", rows: 5 },
  { key: "services", label: "Cosa offrite (un servizio per riga)", rows: 4 },
  { key: "hours", label: "Orari", rows: 2 },
] as const;

const SINGLE = [
  { key: "phone", label: "Telefono", type: "tel" },
  { key: "email", label: "Email", type: "email" },
  { key: "website", label: "Sito web", type: "url" },
  { key: "instagram", label: "Instagram (indirizzo completo)", type: "url" },
  { key: "facebook", label: "Facebook (indirizzo completo)", type: "url" },
  { key: "street", label: "Via e numero", type: "text" },
  { key: "postalCode", label: "CAP", type: "text" },
  { key: "city", label: "Comune", type: "text" },
  { key: "province", label: "Provincia", type: "text" },
] as const;

type Status = { kind: "idle" } | { kind: "saving" } | { kind: "ok" | "error" | "demo"; text: string };

function PartnerForm({
  partner,
  row,
  admin,
  demo,
}: {
  partner: Partner;
  row?: PartnerRow;
  admin: boolean;
  demo: boolean;
}) {
  const [fields, setFields] = useState<PartnerFields>(
    () => cleanFields(row?.data, baseFields(partner)).fields,
  );
  const [visible, setVisible] = useState(row?.visible ?? true);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const change = (fn: (f: PartnerFields) => void) => {
    setStatus({ kind: "idle" });
    setFields((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    const { errors } = cleanFields(fields, baseFields(partner));
    if (errors.length) return setStatus({ kind: "error", text: errors[0] });
    if (demo)
      return setStatus({
        kind: "demo",
        text: "Questa è una dimostrazione: non viene salvato niente e il sito non cambia.",
      });
    setStatus({ kind: "saving" });
    try {
      const { data: auth } = await supabaseBrowser().auth.getSession();
      const res = await fetch("/api/partners", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({ id: partner.id, fields, visible }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Salvataggio non riuscito");
      setStatus({ kind: "ok", text: "Salvato! La pagina Partner è aggiornata." });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Salvataggio non riuscito" });
    }
  }

  const preview = applyFields(partner, fields);

  return (
    <form className={styles.card} onSubmit={save} noValidate aria-label={partner.name}>
      <h1>{partner.name}</h1>
      <p className={styles.help}>
        Quello che scrivi qui compare nella pagina Partner del sito. Inglese e tedesco sono facoltativi: se
        cambi l&apos;italiano e li lasci com&apos;erano, si mostra il testo italiano.
      </p>
      {admin && (
        <label className={styles.verified}>
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          Visibile sul sito
        </label>
      )}

      {TRANSLATED.map(({ key, label, rows }) => (
        <div key={key} className={styles.partnerField}>
          <label>
            {label}
            <textarea
              aria-label={label}
              rows={rows}
              value={fields[key].it}
              onChange={(e) => change((f) => void (f[key].it = e.target.value))}
            />
          </label>
          <details>
            <summary>Inglese e tedesco</summary>
            {(["en", "de"] as const).map((l) => (
              <label key={l}>
                {label} ({l === "en" ? "inglese" : "tedesco"})
                <textarea
                  aria-label={`${label} (${l === "en" ? "inglese" : "tedesco"})`}
                  rows={rows}
                  value={fields[key][l]}
                  onChange={(e) => change((f) => void (f[key][l] = e.target.value))}
                />
              </label>
            ))}
          </details>
        </div>
      ))}

      <div className={styles.partnerGrid}>
        {SINGLE.map(({ key, label, type }) => (
          <label key={key}>
            {label}
            <input
              type={type}
              value={fields[key]}
              onChange={(e) => change((f) => void (f[key] = e.target.value))}
            />
          </label>
        ))}
      </div>
      <p className={styles.help}>Un campo lasciato vuoto non compare sul sito.</p>
      {preview.services.length > 0 && (
        <p className={styles.help}>Servizi mostrati: {preview.services.map((s) => s.it).join(" · ")}</p>
      )}

      {status.kind !== "idle" && status.kind !== "saving" && (
        <p className={styles.status} data-kind={status.kind} role="status">
          {status.text}
        </p>
      )}
      <Button type="submit" icon={<Save />} disabled={status.kind === "saving"}>
        {status.kind === "saving" ? "Salvo…" : `Salva la scheda`}
      </Button>
    </form>
  );
}

/** Quello che vede un'attività amica dopo l'accesso: solo la propria scheda. */
export function PartnerArea({
  email,
  ids,
  rows,
}: {
  email: string;
  ids: string[];
  rows: PartnerRow[] | null;
}) {
  const [settings, setSettings] = useState(false);
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.brand}>
          <LogoMark className={styles.mark} />
          <div>
            <strong>La tua scheda</strong>
            <span>{email}</span>
          </div>
        </div>
        <div className={styles.topLinks}>
          <a href={`${site.url}/it/partners#${ids[0]}`} className={styles.back}>
            Vedi sul sito
          </a>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label="Esci"
            title="Esci"
            onClick={() => void supabaseBrowser().auth.signOut()}
          >
            <LogOut />
          </button>
        </div>
      </header>
      <nav className={styles.tabs} aria-label="Sezioni">
        <button type="button" aria-pressed={!settings} onClick={() => setSettings(false)}>
          <Handshake aria-hidden="true" />
          La mia scheda
        </button>
        <button type="button" aria-pressed={settings} onClick={() => setSettings(true)}>
          <Settings aria-hidden="true" />
          Impostazioni
        </button>
      </nav>
      <main className={styles.main}>
        {/* La scheda resta montata: passando alle impostazioni non si perde quello che si sta scrivendo */}
        <div hidden={settings} className={styles.partnerList}>
          <PartnerCards rows={rows} ids={ids} admin={false} demo={false} />
        </div>
        {settings && <Security email={email} />}
      </main>
    </div>
  );
}
