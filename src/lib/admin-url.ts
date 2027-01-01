/** Indirizzo della pagina di accesso del gestionale, da usare nel browser (cambia sul sottodominio). */
export function adminHome() {
  const { origin, hostname } = window.location;
  return `${origin}${hostname.startsWith("gestionale.") ? "/" : "/gestionale"}`;
}
