import { getLiveData, getPartnerCards } from "@/lib/live-server";
import { Gestione } from "../Gestione";
import { gestioneProps } from "../props";

/**
 * Copia dimostrativa del gestionale, senza accesso: mostra i dati pubblici del sito
 * e non salva niente (per farlo vedere a qualcuno senza dargli la password).
 */
export default async function DemoPage() {
  return (
    <Gestione {...await gestioneProps()} demo={await getLiveData()} demoCards={await getPartnerCards()} />
  );
}
