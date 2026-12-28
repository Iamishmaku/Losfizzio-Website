"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { LogIn } from "lucide-react";
import { liveFromRows, type LiveData, type LiveRows } from "@/data/live";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { LogoMark } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import styles from "./Gestione.module.scss";

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={styles.login}>
      <LogoMark className={styles.loginMark} />
      <h1>{title}</h1>
      {children}
    </main>
  );
}

const signOut = () => void supabaseBrowser().auth.signOut();

/**
 * Mostra l'editor solo a chi ha fatto l'accesso con un account autorizzato (tabella "admins").
 * È solo la porta d'ingresso: a impedire davvero le modifiche sono le regole del database.
 */
export function Access({ children }: { children: (data: LiveData, email: string) => ReactNode }) {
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

  if (session === undefined) return <Box title="Un attimo…">{null}</Box>;
  if (!session) return <Login />;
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
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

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

  async function forgot() {
    if (!email.trim()) {
      setMessage({ kind: "error", text: "Scrivi prima la tua email qui sopra." });
      return;
    }
    setBusy(true);
    const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/gestionale`,
    });
    setBusy(false);
    setMessage(
      error
        ? { kind: "error", text: "Non riesco a inviare l'email adesso. Riprova tra poco." }
        : {
            kind: "ok",
            text: "Se l'indirizzo è registrato, ti arriva un'email per scegliere una nuova password.",
          },
    );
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
        <button type="button" className={styles.linkBtn} onClick={forgot} disabled={busy}>
          Password dimenticata?
        </button>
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

type Loaded =
  { kind: "loading" } | { kind: "denied" } | { kind: "error" } | { kind: "ready"; data: LiveData };

async function load(): Promise<Loaded> {
  const db = supabaseBrowser();
  const admin = await db.from("admins").select("email").maybeSingle();
  if (admin.error) return { kind: "error" };
  if (!admin.data) return { kind: "denied" };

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
  return { kind: "ready", data: liveFromRows(rows) };
}

function Loader({
  email,
  children,
}: {
  email: string;
  children: (data: LiveData, email: string) => ReactNode;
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

  if (state.kind === "ready") return children(state.data, email);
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
