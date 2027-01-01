"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Fingerprint, LogIn } from "lucide-react";
import { liveFromRows, type LiveData, type LiveRows } from "@/data/live";
import type { PartnerRow } from "@/data/partner-cards";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { Button } from "@/components/ui/Button";
import { Box } from "./Box";
import { CodeStep } from "./CodeStep";
import styles from "./Gestione.module.scss";

const signOut = () => void supabaseBrowser().auth.signOut();

/**
 * Mostra l'editor solo a chi ha fatto l'accesso con un account autorizzato (tabella "admins").
 * È solo la porta d'ingresso: a impedire davvero le modifiche sono le regole del database.
 */
export function Access({ children }: { children: (session: Signed, email: string) => ReactNode }) {
  // undefined = sto ancora controllando
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    const { data } = supabaseBrowser().auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Con la verifica in due passaggi attiva, dopo password o passkey serve il codice
  const [level, setLevel] = useState<{ user: string; needsCode: boolean } | null>(null);
  useEffect(() => {
    if (!session) return;
    let current = true;
    supabaseBrowser()
      .auth.mfa.getAuthenticatorAssuranceLevel()
      .then(({ data }) => {
        const needsCode = data?.nextLevel === "aal2" && data.currentLevel !== "aal2";
        if (current) setLevel({ user: session.user.id, needsCode });
      });
    return () => {
      current = false;
    };
  }, [session]);

  if (session === undefined) return <Box title="Un attimo…">{null}</Box>;
  if (!session) return <Login />;
  if (level?.user !== session.user.id) return <Box title="Un attimo…">{null}</Box>;
  if (level.needsCode) return <CodeStep />;
  if (recovery) return <NewPassword onDone={() => setRecovery(false)} />;
  return (
    <Loader key={session.user.id} email={session.user.email ?? ""}>
      {children}
    </Loader>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      setMessage({
        kind: "error",
        text:
          error.code === "invalid_credentials"
            ? "Email o password sbagliata."
            : error.status === 429
              ? "Troppi tentativi: aspetta qualche minuto."
              : "Accesso non riuscito. Riprova tra poco.",
      });
    }
  }

  async function passkey() {
    setBusy(true);
    setMessage(null);
    const { error } = await supabaseBrowser().auth.signInWithPasskey();
    setBusy(false);
    if (error)
      setMessage({
        kind: "error",
        text: "Accesso con passkey non riuscito. Entra con la password e aggiungine una dalle Impostazioni.",
      });
  }

  return (
    <Box title="Gestione del sito">
      <form onSubmit={submit} className={styles.loginForm}>
        <label>
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {message && (
          <p className={styles.status} data-kind={message.kind} role="alert">
            {message.text}
          </p>
        )}
        <Button type="submit" icon={<LogIn />} disabled={busy}>
          Entra
        </Button>
        <Button type="button" variant="secondary" icon={<Fingerprint />} onClick={passkey} disabled={busy}>
          Entra con passkey
        </Button>
        <Link href="/gestionale/password" className={styles.linkBtn}>
          Password dimenticata?
        </Link>
      </form>
    </Box>
  );
}

function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error: failed } = await supabaseBrowser().auth.updateUser({ password });
    setBusy(false);
    if (failed) setError("Password non accettata: provane una più lunga e diversa da quella di prima.");
    else onDone();
  }

  return (
    <Box title="Nuova password">
      <form onSubmit={submit} className={styles.loginForm}>
        <label>
          Scegli una password (almeno 10 caratteri)
          <input
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p className={styles.status} data-kind="error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          Salva la password
        </Button>
      </form>
    </Box>
  );
}

/** Chi è entrato: il titolare (tutto il sito) oppure un'attività amica (solo la sua scheda). */
export type Signed =
  | { role: "admin"; data: LiveData; cards: PartnerRow[] | null }
  | { role: "partner"; ids: string[]; cards: PartnerRow[] | null };

type Loaded =
  { kind: "loading" } | { kind: "denied" } | { kind: "error" } | { kind: "ready"; session: Signed };

const missingTable = (code?: string) => code === "PGRST205" || code === "42P01";

/** Le schede partner salvate: null se la tabella non c'è ancora. */
async function loadCards(): Promise<PartnerRow[] | null> {
  const res = await supabaseBrowser().from("partner_cards").select("id,data,visible");
  if (res.error && !missingTable(res.error.code)) throw res.error;
  return res.error ? null : (res.data as PartnerRow[]);
}

async function load(): Promise<Loaded> {
  const db = supabaseBrowser();
  const admin = await db.from("admins").select("email").maybeSingle();
  if (admin.error) return { kind: "error" };
  if (!admin.data) {
    const mine = await db.from("partner_editors").select("partner_id");
    if (mine.error && !missingTable(mine.error.code)) return { kind: "error" };
    const ids = (mine.data ?? []).map((r) => r.partner_id as string);
    if (!ids.length) return { kind: "denied" };
    return { kind: "ready", session: { role: "partner", ids, cards: await loadCards() } };
  }

  const [items, hours, closures, settings, dishes] = await Promise.all([
    db.from("menu_items").select("id,price,available,allergens"),
    db.from("opening_hours").select("season,day,slots"),
    db.from("closures").select("date_from,date_to").order("date_from"),
    db.from("settings").select("allergens_verified").eq("id", 1),
    db.from("custom_dishes").select("id,category,name,ingredients,extra,vegetarian,spicy").order("sort"),
  ]);
  if (items.error || hours.error || closures.error || settings.error) return { kind: "error" };
  // Tabella non ancora creata (schema.sql da rieseguire): il resto del gestionale funziona lo stesso
  const noDishes = dishes.error?.code === "PGRST205" || dishes.error?.code === "42P01";
  if (dishes.error && !noDishes) return { kind: "error" };
  const rows = {
    items: items.data,
    hours: hours.data,
    closures: closures.data,
    settings: settings.data,
    dishes: noDishes ? null : dishes.data,
  } as LiveRows;
  return { kind: "ready", session: { role: "admin", data: liveFromRows(rows), cards: await loadCards() } };
}

function Loader({
  email,
  children,
}: {
  email: string;
  children: (session: Signed, email: string) => ReactNode;
}) {
  const [state, setState] = useState<Loaded>({ kind: "loading" });

  useEffect(() => {
    let current = true;
    load()
      .catch((): Loaded => ({ kind: "error" }))
      .then((next) => {
        if (current) setState(next);
      });
    return () => {
      current = false;
    };
  }, []);

  if (state.kind === "ready") return children(state.session, email);
  if (state.kind === "loading") return <Box title="Carico i dati…">{null}</Box>;
  return (
    <Box title={state.kind === "denied" ? "Account non autorizzato" : "Qualcosa non va"}>
      <p>
        {state.kind === "denied"
          ? `${email} non può modificare il sito.`
          : "Non riesco a leggere i dati. Ricarica la pagina tra poco."}
      </p>
      <Button type="button" variant="secondary" onClick={signOut}>
        Esci
      </Button>
    </Box>
  );
}
