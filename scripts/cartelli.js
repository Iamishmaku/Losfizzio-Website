// Rigenera i cartelli QR scaricabili (public/images/qr) fotografando quelli della pagina /gestionale.
// Uso: avvia il sito SENZA le variabili Supabase (npm run build && npx next start -p 3100), poi
// node scripts/cartelli.js [http://localhost:3100]   (serve Playwright con Chromium)
const { chromium } = require("playwright");

(async () => {
  const base = process.argv[2] || "http://localhost:3100";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 4 });
  await page.goto(`${base}/gestionale`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "QR code" }).click();
  await page.addStyleTag({
    content: "html,body,body *:not(article):not(article *){background:transparent!important} article{box-shadow:none!important} *{transition:none!important}",
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const sheets = page.locator("article:visible");
  for (const [i, name] of ["menu", "recensione"].entries()) {
    await sheets.nth(i).screenshot({ path: `public/images/qr/cartello-${name}.png`, omitBackground: true });
  }
  await page.pdf({ path: process.env.PDF_A4 || "public/images/qr/cartelli-a4.pdf", preferCSSPageSize: true });
  await browser.close();
})();
