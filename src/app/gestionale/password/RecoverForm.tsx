"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { adminHome } from "@/lib/admin-url";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { supabaseConfigured } from "@/lib/supabase-config";
import { Button } from "@/components/ui/Button";
import { Box } from "../Box";
import styles from "../Gestione.module.scss";

/** Pagina "Password dimenticata": si scrive solo l'email e arriva il link per sceglierne una nuova. */
export function RecoverForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return setError("Scrivi la tua email.");
    if (!supabaseConfigured)
      return setError("Database non collegato: qui non si può recuperare la password.");
    setBusy(true);
    setError("");
    const { error: failed } = await supabaseBrowser().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: adminHome(),
    });
    setBusy(false);
    if (!failed) return setSent(true);
    setError(
      failed.status === 429
        ? "Troppe richieste: aspetta un'ora e riprova."
        : "Non riesco a inviare l'email adesso. Riprova più tardi.",
    );
  }

  return (
    <Box title="Password dimenticata">
      {sent ? (
        <p className={styles.loginText} role="status">
          Se <strong>{email.trim()}</strong> è registrata, ti arriva un&apos;email con il link per scegliere
          una nuova password. Controlla anche nello spam.
        </p>
      ) : (
        <form onSubmit={submit} className={styles.loginForm} noValidate>
          <p className={styles.loginText}>Scrivi la tua email: ti mandiamo il link per cambiare password.</p>
          <label>
            Email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {error && (
            <p className={styles.status} data-kind="error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" icon={<Send />} disabled={busy}>
            Inviami il link
          </Button>
        </form>
      )}
      <Link href="/gestionale" className={styles.linkBtn}>
        Torna all&apos;accesso
      </Link>
    </Box>
  );
}
