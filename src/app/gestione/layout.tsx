import type { Metadata, Viewport } from "next";
import { fontClasses } from "@/fonts/fonts";
import "@/styles/globals.scss";
import "./print.css";

export const metadata: Metadata = {
  title: "Gestione · Lo Sfizio",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#c8321f" };

/** Pagina riservata al titolare: niente menu del sito, niente statistiche. */
export default function GestioneLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={fontClasses}>
      <body>{children}</body>
    </html>
  );
}
