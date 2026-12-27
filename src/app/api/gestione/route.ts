import { createHash, timingSafeEqual } from "node:crypto";
import { baseMenu } from "@/data/menu";
import { validateGestione } from "@/data/gestione";

/**
 * Salvataggio della pagina /gestione: controlla la password, controlla i dati e li scrive in
 * src/data/gestione.json su GitHub. Vercel vede la modifica e ripubblica il sito da solo (1–2 minuti).
 *
 * Impostazioni da mettere su Vercel (Settings → Environment Variables):
 * - GESTIONE_PASSWORD: la password per entrare nella pagina;
 * - GESTIONE_GITHUB_TOKEN: token GitHub "fine-grained" con permesso Contents: Read and write solo su questo repository;
 * - GESTIONE_BRANCH (facoltativo): il ramo da aggiornare; se manca, quello da cui è stato pubblicato il sito.
 */
const FILE = "src/data/gestione.json";

function sameText(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const password = process.env.GESTIONE_PASSWORD;
  const token = process.env.GESTIONE_GITHUB_TOKEN;
  if (!password || !token) {
    return reply(503, { error: "Salvataggio non ancora attivo: mancano le impostazioni su Vercel." });
  }

  let body: { password?: unknown; data?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply(400, { error: "Richiesta non valida" });
  }

  if (typeof body.password !== "string" || !sameText(body.password, password)) {
    await wait(1500); // rallenta chi prova password a caso
    return reply(401, { error: "Password sbagliata" });
  }

  const ids = new Set(baseMenu.flatMap((c) => c.items.map((i) => i.id)));
  const checked = validateGestione(body.data, ids);
  if (!checked.ok) return reply(400, { error: checked.error });

  const owner = process.env.VERCEL_GIT_REPO_OWNER ?? "Iamishmaku";
  const repo = process.env.VERCEL_GIT_REPO_SLUG ?? "Losfizzio-Website";
  const branch = process.env.GESTIONE_BRANCH || process.env.VERCEL_GIT_COMMIT_REF;
  if (!branch) return reply(503, { error: "Ramo da aggiornare non impostato (GESTIONE_BRANCH)." });

  const api = `https://api.github.com/repos/${owner}/${repo}/contents/${FILE}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "losfizio-gestione",
  };

  const current = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers, cache: "no-store" });
  if (!current.ok) return reply(502, { error: `GitHub non risponde (${current.status}). Riprova tra poco.` });
  const { sha } = (await current.json()) as { sha: string };

  const content = Buffer.from(JSON.stringify(checked.data, null, 2) + "\n").toString("base64");
  const saved = await fetch(api, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message: "Gestione: aggiornati orari, chiusure o menu dalla pagina /gestione",
      content,
      sha,
      branch,
    }),
  });
  if (saved.status === 409)
    return reply(409, { error: "Qualcun altro ha appena salvato: ricarica la pagina e riprova." });
  if (!saved.ok)
    return reply(502, { error: `Salvataggio non riuscito (${saved.status}). Riprova tra poco.` });

  return reply(200, { ok: true });
}
