import { Gestione } from "./Gestione";
import { gestioneProps } from "./props";

export default async function GestionePage() {
  return <Gestione {...await gestioneProps()} />;
}
