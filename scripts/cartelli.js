// Rigenera i cartelli QR scaricabili (public/images/qr, in PDF) partendo da quelli della pagina /gestionale.
// Uso: avvia il sito SENZA le variabili Supabase (npm run build && npx next start -p 3100), poi
// node scripts/cartelli.js [http://localhost:3100]   (serve Playwright con Chromium)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { chromium } = require("playwright");

const DIR = "public/images/qr";

(async () => {
  const base = process.argv[2] || "http://localhost:3100";
  const browser = await chromium.launch();

  async function openCards() {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    await page.goto(`${base}/gestionale`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "QR code" }).click();
    await page.evaluate(() => document.fonts.ready);
    return page;
  }

  // Foglio A4 con 4 cartelli: la stessa impaginazione di "Stampa i cartelli"
  const sheet = await openCards();
  await sheet.pdf({ path: `${DIR}/cartelli-a4.pdf`, preferCSSPageSize: true, printBackground: true });

  // Un PDF per cartello, grande quanto il cartello (A6)
  for (const [i, name] of ["menu", "recensione"].entries()) {
    const page = await openCards();
    await page.emulateMedia({ media: "screen" });
    await page.evaluate((index) => {
      const card = [...document.querySelectorAll("article")].filter((a) => a.offsetParent)[index];
      document.body.innerHTML = card.outerHTML;
    }, i);
    await page.addStyleTag({
      content:
        "@page{size:105mm 148mm!important;margin:0!important} html,body{margin:0!important;padding:0!important;background:#fff!important;min-height:0!important} article{box-shadow:none!important;margin:0!important;zoom:1!important}",
    });
    await page.pdf({ path: `${DIR}/cartello-${name}.pdf`, preferCSSPageSize: true, printBackground: true });
  }

  await browser.close();
})();
