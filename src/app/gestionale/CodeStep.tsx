"use client";

import { useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { Button } from "@/components/ui/Button";
import { Box } from "./Box";
import styles from "./Gestione.module.scss";

/** Secondo passaggio dell'accesso: il codice dell'app di verifica. */
export function CodeStep() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const mfa = supabaseBrowser().auth.mfa;
    const { data } = await mfa.listFactors();
    // Con più dispositivi registrati il codice può venire da uno qualsiasi
    for (const factor of data?.totp ?? []) {
      const { error: failed } = await mfa.challengeAndVerify({ factorId: factor.id, code });
      if (!failed) return;
      if (failed.status === 429) break;
    }
    setBusy(false);
    setCode("");
    setError("Codice sbagliato o scaduto. Riprova con quello che vedi ora nell'app.");
  }

  return (
    <Box title="Codice di verifica">
      <form onSubmit={submit} className={styles.loginForm} noValidate>
        <label>
          Scrivi le 6 cifre dell&apos;app di verifica
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        </label>
        {error && (
          <p className={styles.status} data-kind="error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" icon={<ShieldCheck />} disabled={busy || code.length !== 6}>
          Conferma
        </Button>
        <button
          type="button"
          className={styles.linkBtn}
          onClick={() => void supabaseBrowser().auth.signOut()}
        >
          Esci
        </button>
      </form>
    </Box>
  );
}
