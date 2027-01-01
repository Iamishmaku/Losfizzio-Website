import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, isLocale, matchLocale } from "@/i18n/config";

/** File veri del sito con estensione: vanno serviti così come sono. */
const SITE_FILES = new Set([
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
  "/llms.txt",
  "/icon.svg",
]);
const PUBLIC_DIRS = ["/images/", "/.well-known/"];

/**
 * Pagine esistenti (dopo la lingua). Se aggiungi una pagina in src/app/[lang], aggiungila anche qui,
 * altrimenti il suo indirizzo porterebbe alla pagina 404.
 */
const PAGES = new Set(["", "menu", "partners", "privacy", "opengraph-image"]);

function notFound(request: NextRequest) {
  return NextResponse.redirect(new URL("/404", request.url), 307);
}

/** Indirizzi del sottodominio del gestionale e pagine a cui corrispondono. */
const ADMIN_PAGES: Record<string, string> = {
  "/": "/gestionale",
  "/password": "/gestionale/password",
  "/demo": "/gestionale/demo",
};

function adminHost(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const url = request.nextUrl.clone();
  if (pathname in ADMIN_PAGES) {
    url.pathname = ADMIN_PAGES[pathname];
    return NextResponse.rewrite(url);
  }
  // "/gestionale/…" → indirizzo corto
  const short = Object.keys(ADMIN_PAGES).find((k) => ADMIN_PAGES[k] === pathname);
  if (short) {
    url.pathname = short;
    return NextResponse.redirect(url, 307);
  }
  if (SITE_FILES.has(pathname) || PUBLIC_DIRS.some((d) => pathname.startsWith(d))) return;
  // Tutto il resto è del sito principale
  return NextResponse.redirect(new URL(pathname, "https://www.losfiziodro.it"), 307);
}

/**
 * - Indirizzi inesistenti (con o senza estensione) → pagina /404.
 * - Indirizzi senza lingua (es. "/" o "/menu") → lingua scelta in precedenza (cookie),
 *   altrimenti quella del browser (Accept-Language), altrimenti l'italiano.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // gestionale.losfiziodro.it apre direttamente il gestionale
  if (request.headers.get("host")?.startsWith("gestionale.")) return adminHost(request);
  if (pathname === "/404") return;
  // Pagina riservata al titolare (senza lingua, non indicizzata)
  if (["/gestionale", "/gestionale/password", "/gestionale/demo"].includes(pathname)) return;

  // File con estensione
  if (pathname.includes(".")) {
    if (SITE_FILES.has(pathname) || PUBLIC_DIRS.some((d) => pathname.startsWith(d))) return;
    return notFound(request);
  }

  const parts = pathname.split("/").filter(Boolean);

  // Indirizzo con la lingua: esiste solo se la pagina è tra quelle note
  if (isLocale(parts[0])) {
    return PAGES.has(parts.slice(1).join("/")) ? undefined : notFound(request);
  }

  // Indirizzo senza lingua: se la pagina non esiste, niente giri inutili
  if (!PAGES.has(parts.join("/"))) return notFound(request);

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : matchLocale(request.headers.get("accept-language"));

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${parts.length ? `/${parts.join("/")}` : ""}`;
  const res = NextResponse.redirect(url);
  // La scelta dipende dagli header della richiesta: le cache non devono condividerla tra utenti
  res.headers.set("Vary", "Accept-Language, Cookie");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = {
  // Esclude i file interni di Next e di Vercel (es. Speed Insights) e l'icona generata
  matcher: ["/((?!_next/|_vercel/|api/|apple-icon).*)"],
};
