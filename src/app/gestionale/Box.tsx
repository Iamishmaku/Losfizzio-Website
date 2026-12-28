import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/Logo";
import styles from "./Gestione.module.scss";

/** Riquadro centrato delle schermate di accesso. */
export function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={styles.login}>
      <LogoMark className={styles.loginMark} />
      <h1>{title}</h1>
      {children}
    </main>
  );
}
