# Lo Sfizio · Sito web

Sito della pizzeria **Lo Sfizio** in piazza a Dro (TN). È un sito statico in Next.js, pronto per Vercel.

## Stack

| Cosa | Libreria |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, tutte le pagine prerenderizzate) + React 19 + TypeScript |
| Stili | [Sass](https://sass-lang.com) con CSS Modules (`*.module.scss`) + variabili/mixin in `src/styles/_abstracts.scss` |
| Animazioni | [Framer Motion](https://motion.dev): parallax, comparse allo scroll, transizioni di tab e form |
| Componenti UI | [Radix UI](https://www.radix-ui.com) (Dialog, Tabs, Accordion, Tooltip, Dropdown Menu): accessibili e senza stile, stilizzati in Sass |
| Carosello | [Embla Carousel](https://www.embla-carousel.com) + autoplay |
| Scroll fluido | [Lenis](https://lenis.darkroom.engineering) (si disattiva se l'utente preferisce meno animazioni) |
| Icone | [Lucide](https://lucide.dev) |
| Font | Fraunces + Manrope, ospitati nel progetto (`src/fonts`, licenza OFL) |

## Comandi

```bash
npm install
npm run dev        # sviluppo su http://localhost:3000
npm run build      # build di produzione
npm start          # avvia la build
npm run lint       # ESLint
npm run typecheck  # TypeScript
npm run format     # Prettier
```

Serve Node.js 20.9 o superiore.

## Chiusure straordinarie

Per ferie o chiusure, aggiungi le date dalla pagina `/gestionale` (senza Supabase: `closures` in `src/data/gestione.json`, formato `AAAA-MM-GG`, estremi inclusi).
Durante la chiusura il sito mostra un avviso su tutte le pagine, il badge "Chiuso · riapre …" e un riquadro negli orari;
il giorno della riapertura gli avvisi spariscono da soli.

## Pagina di gestione (/gestionale)

Pagina riservata al titolare (non indicizzata) per cambiare **chiusure, orari, prezzi, piatti disponibili e
allergeni**, aggiungere piatti e stampare i **cartelli con il QR code** del menu e delle recensioni.

I dati stanno su **Supabase**; si entra con email e password, e modifica solo chi è nella tabella `admins`
(lo controllano le regole del database, non solo la pagina). Senza Supabase la pagina è in **modalità prova**:
si può provare tutto ma non salva, e il sito usa i valori di `gestione.json`, `menu.ts` e `allergens.ts`.

### Attivazione (una volta sola)

1. Su supabase.com crea un progetto (regione: Francoforte).
2. SQL Editor → incolla ed esegui `supabase/schema.sql`, poi `supabase/seed.sql`.
3. Authentication → Users → Add user → Create new user (email, password, "Auto Confirm User").
4. SQL Editor: `insert into public.admins (email) values ('la-tua-email-in-minuscolo');`
5. Authentication → Sign In / Providers: disattiva "Allow new users to sign up".
6. Authentication → URL Configuration: Site URL `https://www.losfiziodro.it`, Redirect URL `https://www.losfiziodro.it/gestionale`.
7. Vercel → Settings → Environment Variables: `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (la chiave "publishable" o "anon", **mai** la "secret"/"service_role"), poi Redeploy.

Vercel chiama ogni giorno `/api/keepalive`, così il progetto Supabase gratuito non va in pausa.
I piatti nuovi si aggiungono da `/gestionale` ("Aggiungi un piatto"), scegliendo gli ingredienti già tradotti di
`src/data/ingredients.ts`. I piatti del menu originale (nomi, descrizioni, traduzioni) restano in `src/data/menu.ts`.
Dopo un aggiornamento di `supabase/schema.sql` basta rieseguirlo tutto nel SQL Editor: non cancella i dati.
`supabase/seed.sql` si rigenera con `npx tsx scripts/supabase-seed.ts > supabase/seed.sql`.

I cartelli scaricabili (`public/images/qr`) vanno rigenerati con `node scripts/cartelli.js` se cambiano
il telefono o i link dei QR (le istruzioni sono in cima al file).

`/gestionale/demo` è una copia dimostrativa senza accesso: mostra i dati pubblici e non salva niente.

## Sicurezza e indirizzo del gestionale

- `gestionale.losfiziodro.it` apre il gestionale (vedi `src/proxy.ts`). Serve il dominio aggiunto al progetto Vercel
  e il record CNAME `gestionale` su Cloudflare (solo DNS).
- Supabase → Authentication → URL Configuration: Redirect URL `https://gestionale.losfiziodro.it/**`.
- Passkey: Supabase → Authentication → Passkeys, attiva con RP ID `losfiziodro.it` e origini
  `https://gestionale.losfiziodro.it`, `https://www.losfiziodro.it`. Non cambiare l'RP ID: le passkey create smetterebbero di funzionare.
- Verifica in due passaggi (app TOTP): si attiva da Impostazioni. Per chi l'ha attivata, il database accetta
  modifiche solo dopo il codice (`mfa_ok()` in `supabase/schema.sql`).
- Qualcuno resta fuori (telefono perso): SQL Editor →
  `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'email');`

## Schede dei partner

Le attività amiche possono modificare la propria scheda della pagina Partner da `/gestionale`, con un accesso
che vede solo quella (il titolare le modifica tutte dalla sezione "Partner" e può nasconderle).
Per creare un accesso: Supabase → Authentication → Add user, poi nel SQL Editor
`insert into public.partner_editors (email, partner_id) values ('email-in-minuscolo', 'lelettrica');`
(oppure `'elias-adventure-park'`). Per toglierlo: `delete from public.partner_editors where email = '...';`.
I valori di partenza, i loghi e le attività nuove stanno in `src/data/partners.ts`.

## Allergeni

I 14 allergeni del Regolamento UE 1169/2011, piatto per piatto, si modificano da `/gestionale`.
La prima versione (`src/data/allergens.ts`) è ricavata solo dagli ingredienti scritti nel menu: va controllata
con la pizzeria (impasti, salse, salumi, fritture). Finché non si spunta "Ho controllato gli allergeni",
gli allergeni **non compaiono** sul sito.

## Pagina 404

Ogni indirizzo inesistente porta a `/404`. L'elenco delle pagine esistenti (home, menu, partners, privacy) è in `src/proxy.ts` (`PAGES`):
se si aggiunge una pagina nuova in `src/app/[lang]`, va aggiunta anche lì.

## Lingue e tema

- **Lingue:** italiano, inglese, tedesco, polacco, slovacco e ceco, con indirizzi separati
  (`/it`, `/en`, `/de`, `/pl`, `/sk`, `/cs`), tutti statici.
  Chi apre `/` viene mandato nella sua lingua: prima conta quella scelta in precedenza sul sito (cookie),
  poi la lingua del browser/sistema. Per le altre lingue (francese, olandese…) si usa l'inglese,
  per i motori di ricerca l'italiano. Lo fa `src/proxy.ts`.
- **Tema chiaro/scuro:** segue il sistema operativo. Si cambia in qualsiasi momento dall'header
  (icona schermo/sole/luna: Automatico, Chiaro, Scuro) e la scelta resta salvata nel browser.
- Anche la lingua si cambia dall'header (icona globo con la sigla: IT, EN, DE).

## Dove modificare i contenuti

Tutti i contenuti stanno in pochi file. Modificandoli si aggiornano le pagine, il SEO e i dati strutturati per Google.

- `src/data/site.ts`: indirizzo, telefono, WhatsApp, e-mail, social, **orari**
- `src/data/menu.ts`: categorie, piatti, prezzi, etichette (vegetariana, piccante…), ingredienti per il disegno della pizza
  e pizze in evidenza. Ogni testo è scritto come `l("italiano", "english", "deutsch")`;
  polacco, slovacco e ceco sono in `src/i18n/content.ts`, cercati con il testo italiano (se manca una traduzione si usa l'inglese)
- `src/data/partners.ts`: aziende amiche e partner della pagina `/partners` (logo in `public/images/partners`).
  Per aggiungerne una basta un nuovo elemento nell'elenco `partners` (nome, descrizione in italiano, inglese e tedesco, contatti; le altre lingue in `src/i18n/content.ts`):
  i campi facoltativi vuoti non vengono mostrati e pagina, sitemap, dati strutturati e `llms.txt` si aggiornano da soli
- `src/i18n/dictionaries/it.ts`, `en.ts`, `de.ts`, `pl.ts`, `sk.ts`, `cs.ts`: tutti i testi del sito in ogni lingua (comprese le FAQ).
  Le traduzioni in polacco, slovacco e ceco non sono state fatte da madrelingua: conviene farle rileggere.
  Le parti tra `*asterischi*` vengono evidenziate in rosso

### ⚠️ Da verificare prima di andare online

I dati reali della pizzeria non erano disponibili, quindi alcuni valori sono **segnaposto**. Sono tutti marcati con `DA VERIFICARE`:

- [x] Nome: "Lo Sfizio" (confermato)
- [x] Indirizzo: Piazza Repubblica 15, 38074 Dro (TN)
- [x] Numero di telefono e WhatsApp: `388 907 7320` (su WhatsApp solo chiamate, niente messaggi)
- [x] E-mail: non c'è (resta nascosta)
- [x] Orario invernale: lun, mar, gio, ven 11:30–14:00 e 17:30–22:30, mercoledì chiuso, sab–dom 11:30–22:30
- [x] Orario estivo: tutti i giorni 11:30–22:30
- [x] Orario estivo dal 1 aprile al 30 settembre (`summer` in `src/data/site.ts`): il sito cambia orario da solo
- [x] Menu dal menu cartaceo (novembre 2026), tradotto in inglese e tedesco
- [ ] Prezzo pizza senza glutine (ora "prezzo su richiesta": dipende dalla pizza scelta)
- [x] Risposte delle FAQ: carta sì, pizza senza glutine sì, prenotazione non obbligatoria
- [x] Instagram (@losfiziodro) e Facebook
- [x] Privacy riscritta su misura (niente account, moduli o statistiche; un solo cookie tecnico per la lingua)
- [x] Impresa: Ishmaku Sauela (Registro Imprese, Piazza Repubblica 15, Dro)
- [x] Partita IVA 02461210227 (`legal.vatNumber` in `src/data/site.ts`): compare in fondo alla pagina e nella privacy

### Ordini e prenotazioni

Sul sito non ci sono prenotazioni né ordini online: la sezione "Ordina da asporto" spiega come ordinare per telefono.
Con `contacts.whatsapp` compilato in `src/data/site.ts` compare il pulsante "Chiamaci su WhatsApp" (solo chiamate, niente messaggi): apre la chat e il cliente tocca l'icona del telefono.

## Deploy su Vercel

Il progetto Vercel **losfizzio-website-884e** è collegato a GitHub: ogni modifica salvata sul repository viene pubblicata da sola.

- Indirizzo principale: `https://www.losfiziodro.it` (predefinito nel codice, non servono variabili d'ambiente).
  Per cambiarlo si può creare su Vercel la variabile `NEXT_PUBLIC_SITE_URL`, di tipo *Config*.
- Dominio **losfiziodro.it** comprato su Register.it, con i DNS gestiti da **Cloudflare**
  (nameserver `konnor.ns.cloudflare.com` e `walk.ns.cloudflare.com`). Record su Cloudflare, con proxy disattivato
  (nuvoletta grigia, "DNS only"):
  - **A** `@` → `216.198.79.1`
  - **CNAME** `www` → `5fded2d005e45dd1.vercel-dns-017.com`
- Su Vercel (*Settings → Domains*) `losfiziodro.it` rimanda con un redirect a `www.losfiziodro.it`.

## Struttura

```
src/
  app/[lang]/          pagine in ogni lingua (home, /menu, /privacy, 404) e immagine Open Graph
  app/                 sitemap, robots, manifest, icone, 404 globale
  i18n/                lingue disponibili, dizionari dei testi, rilevamento della lingua
  proxy.ts             reindirizza "/" alla lingua del visitatore
  components/
    layout/            Header (menu mobile, scelta lingua e tema) e Footer
    sections/          sezioni della home (Hero, Chi siamo, Pizze in evidenza, Menu, Orari e mappa, FAQ, Ordina da asporto)
    menu/              menu completo con ricerca e filtri
    ui/                componenti riutilizzabili (Button, Reveal, PizzaArt, OpenStatus…)
    providers/         Lenis, MotionConfig, Tooltip
    seo/               dati strutturati JSON-LD (schema.org Restaurant)
  data/                contenuti modificabili
  lib/                 calcolo orari e stato "aperto/chiuso" sul fuso di Roma
  styles/              Sass globale, variabili e mixin
```

### Immagini

Le pizze sono illustrazioni SVG generate dal codice (`PizzaArt`) a partire dagli ingredienti, così il sito è completo anche senza foto.
Per usare le foto vere mettile in `public/images/menu/` e aggiungi `image: "/images/menu/nome.jpg"` al piatto in `src/data/menu.ts` (istruzioni in `public/images/menu/LEGGIMI.md`).

### Privacy

Il sito non usa cookie di profilazione né strumenti di analisi: salva solo la lingua scelta (cookie tecnico) e il tema (memoria del browser). La mappa di Google si carica solo quando l'utente la richiede.
