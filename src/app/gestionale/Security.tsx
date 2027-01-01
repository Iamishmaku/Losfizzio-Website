"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createClient, type Factor } from "@supabase/supabase-js";
import { Fingerprint, KeyRound, LogOut, Save, ShieldCheck, Trash2 } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { supabaseKey, supabaseUrl } from "@/lib/supabase-config";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "./ConfirmDialog";
import styles from "./Gestione.module.scss";

type Message = { kind: "ok" | "error"; text: string } | null;

function Note({ message }: { message: Message }) {
  return message ? (
    <p className={styles.status} data-kind={message.kind} role="status">
      {message.text}
    </p>
  ) : null;
}

function Card({ title, help, children }: { title: string; help: string; children: ReactNode }) {
  return (
    <section className={styles.card} aria-label={title}>
      <h1>{title}</h1>
      <p className={styles.help}>{help}</p>
      {children}
    </section>
  );
}

/** Impostazioni di sicurezza del proprio account. */
export function Security({ email }: { email: string | null }) {
  if (email === null)
    return (
      <p className={styles.notice}>
        Qui ognuno gestisce password, passkey e verifica in due passaggi del proprio account. Nella
        dimostrazione non ci sono account.
      </p>
    );
  return (
    <>
      <Password email={email} />
      <Passkeys />
      <TwoSteps />
      <Card
        title="Dispositivi"
        help={`Sei entrato come ${email}. Se hai usato un computer non tuo, o hai perso il telefono, chiudi l'accesso ovunque.`}
      >
        <Button
          type="button"
          variant="secondary"
          icon={<LogOut />}
          onClick={() => void supabaseBrowser().auth.signOut({ scope: "global" })}
        >
          Esci da tutti i dispositivi
        </Button>
      </Card>
    </>
  );
}

function Password({ email }: { email: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const fail = (text: string) => {
    setBusy(false);
    setMessage({ kind: "error", text });
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (next.length < 10) return fail("La nuova password deve avere almeno 10 caratteri.");
    if (next !== again) return fail("Le due password nuove non coincidono.");
    setBusy(true);
    // Controllo della password attuale con un collegamento a parte, che non tocca l'accesso in corso
    const check = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "verifica",
      },
    });
    const { error: wrong } = await check.auth.signInWithPassword({ email, password: current });
    if (wrong)
      return fail(
        wrong.code === "invalid_credentials"
          ? "La password attuale è sbagliata."
          : "Non riesco a controllarla. Riprova tra poco.",
      );
    await check.auth.signOut({ scope: "local" });
    const { error } = await supabaseBrowser().auth.updateUser({ password: next });
    if (error) return fail("Password non accettata. Esci, rientra e riprova con una password diversa.");
    setBusy(false);
    setCurrent("");
    setNext("");
    setAgain("");
    setMessage({ kind: "ok", text: "Password cambiata." });
  }

  const field = (label: string, value: string, set: (v: string) => void, auto: string) => (
    <label>
      {label}
      <input type="password" autoComplete={auto} value={value} onChange={(e) => set(e.target.value)} />
    </label>
  );

  return (
    <Card title="Password" help="Per cambiarla serve quella attuale. Almeno 10 caratteri.">
      <form onSubmit={submit} className={styles.settingsForm} noValidate>
        {field("Password attuale", current, setCurrent, "current-password")}
        {field("Nuova password", next, setNext, "new-password")}
        {field("Ripeti la nuova password", again, setAgain, "new-password")}
        <Note message={message} />
        <Button type="submit" icon={<Save />} disabled={busy || !current || !next}>
          Cambia password
        </Button>
      </form>
    </Card>
  );
}

interface Passkey {
  id: string;
  friendly_name?: string;
  created_at: string;
}

const day = (iso: string) => new Date(iso).toLocaleDateString("it-IT");

async function listPasskeys(): Promise<Passkey[] | null> {
  const { data, error } = await supabaseBrowser().auth.passkey.list();
  return error ? null : (data ?? []);
}

function Passkeys() {
  // undefined = sto caricando, null = non disponibili
  const [keys, setKeys] = useState<Passkey[] | null | undefined>(undefined);
  const [message, setMessage] = useState<Message>(null);
  const [removing, setRemoving] = useState<Passkey | null>(null);
  const reload = useCallback(
    () =>
      listPasskeys()
        .catch(() => null)
        .then(setKeys),
    [],
  );
  useEffect(() => void reload(), [reload]);

  async function add() {
    setMessage(null);
    const { error } = await supabaseBrowser().auth.registerPasskey();
    if (error)
      setMessage({ kind: "error", text: "Passkey non aggiunta: operazione annullata o non ancora attiva." });
    else setMessage({ kind: "ok", text: "Passkey aggiunta: la prossima volta premi “Entra con passkey”." });
    await reload();
  }

  async function remove(id: string) {
    setRemoving(null);
    const { error } = await supabaseBrowser().auth.passkey.delete({ passkeyId: id });
    if (error) setMessage({ kind: "error", text: "Non riesco a toglierla. Riprova tra poco." });
    await reload();
  }

  return (
    <Card
      title="Passkey"
      help="Entri con l'impronta, il volto o il PIN del tuo telefono o computer, senza scrivere la password. Aggiungine una per ogni dispositivo che usi."
    >
      {keys === null && (
        <p className={styles.notice}>
          Le passkey non sono ancora attive: vanno accese in Supabase → Authentication → Passkeys.
        </p>
      )}
      {keys && keys.length === 0 && <p className={styles.empty}>Nessuna passkey.</p>}
      {keys && keys.length > 0 && (
        <ul className={styles.factors}>
          {keys.map((k) => (
            <li key={k.id}>
              <Fingerprint aria-hidden="true" />
              <span>
                {k.friendly_name || "Passkey"} <small>aggiunta il {day(k.created_at)}</small>
              </span>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Togli la passkey"
                onClick={() => setRemoving(k)}
              >
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Note message={message} />
      {keys !== null && (
        <Button type="button" icon={<Fingerprint />} onClick={add}>
          Aggiungi una passkey
        </Button>
      )}
      {removing && (
        <ConfirmDialog
          title="Togliere la passkey?"
          message="Da quel dispositivo non potrai più entrare con la passkey."
          onConfirm={() => void remove(removing.id)}
          onCancel={() => setRemoving(null)}
        />
      )}
    </Card>
  );
}

async function listTotp(): Promise<Factor[] | null> {
  const { data, error } = await supabaseBrowser().auth.mfa.listFactors();
  return error ? null : (data.totp ?? []);
}

function TwoSteps() {
  const [factors, setFactors] = useState<Factor[] | null | undefined>(undefined);
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<Message>(null);
  const [removing, setRemoving] = useState<Factor | null>(null);
  const reload = useCallback(
    () =>
      listTotp()
        .catch(() => null)
        .then(setFactors),
    [],
  );
  useEffect(() => void reload(), [reload]);

  const error = (text: string) => setMessage({ kind: "error", text });

  async function start() {
    setMessage(null);
    const mfa = supabaseBrowser().auth.mfa;
    // Via le configurazioni lasciate a metà
    const { data: all } = await mfa.listFactors();
    for (const f of all?.all ?? []) if (f.status !== "verified") await mfa.unenroll({ factorId: f.id });
    const { data, error: failed } = await mfa.enroll({
      factorType: "totp",
      friendlyName: `App ${new Date().toLocaleString("it-IT")}`,
    });
    if (failed) return error("Non riesco ad avviare la configurazione. Riprova tra poco.");
    setSetup({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    if (!setup) return;
    const { error: failed } = await supabaseBrowser().auth.mfa.challengeAndVerify({
      factorId: setup.id,
      code: code.trim(),
    });
    if (failed) return error("Codice sbagliato: controlla l'app e riprova.");
    setSetup(null);
    setCode("");
    setMessage({ kind: "ok", text: "Fatto: d'ora in poi per entrare serve anche il codice dell'app." });
    await reload();
  }

  async function remove(id: string) {
    setRemoving(null);
    const { error: failed } = await supabaseBrowser().auth.mfa.unenroll({ factorId: id });
    if (failed) return error("Non riesco a toglierla. Esci, rientra e riprova.");
    await supabaseBrowser().auth.refreshSession();
    await reload();
  }

  return (
    <Card
      title="Verifica in due passaggi"
      help="Oltre alla password (o alla passkey) si chiede un codice di 6 cifre da un'app come Google Authenticator o Microsoft Authenticator. Per non restare fuori se perdi il telefono, aggiungi l'app anche su un secondo dispositivo."
    >
      {factors && factors.length === 0 && !setup && (
        <p className={styles.notice}>Non è attiva: ti consigliamo di attivarla.</p>
      )}
      {factors && factors.length > 0 && (
        <ul className={styles.factors}>
          {factors.map((f) => (
            <li key={f.id}>
              <ShieldCheck aria-hidden="true" />
              <span>
                App di verifica <small>attivata il {day(f.created_at)}</small>
              </span>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Togli l'app di verifica"
                onClick={() => setRemoving(f)}
              >
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      )}
      {setup ? (
        <form onSubmit={confirm} className={styles.settingsForm} noValidate>
          <p>1. Apri l&apos;app di verifica e inquadra questo codice.</p>
          {/* Il QR arriva da Supabase come immagine già pronta */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.totpQr} src={setup.qr} alt="QR code per l'app di verifica" />
          <p>
            Sei già sul telefono? Nell&apos;app scegli “inserisci chiave” e copia questa:
            <code className={styles.secret}>{setup.secret}</code>
          </p>
          <label>
            2. Scrivi il codice di 6 cifre che compare nell&apos;app
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <Note message={message} />
          <div className={styles.formActions}>
            <Button type="submit" icon={<ShieldCheck />} disabled={code.length !== 6}>
              Attiva
            </Button>
            <Button type="button" variant="secondary" onClick={() => setSetup(null)}>
              Annulla
            </Button>
          </div>
        </form>
      ) : (
        <>
          <Note message={message} />
          <Button type="button" icon={<KeyRound />} onClick={start}>
            {factors?.length ? "Aggiungi un secondo dispositivo" : "Attiva la verifica"}
          </Button>
        </>
      )}
      {removing && (
        <ConfirmDialog
          title="Togliere la verifica?"
          message="Per entrare da quel dispositivo non servirà più il codice."
          onConfirm={() => void remove(removing.id)}
          onCancel={() => setRemoving(null)}
        />
      )}
    </Card>
  );
}
