// Ouvre la galerie et compare le classeur des sept designs : npm --prefix mobile run galerie
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { startServer } from '../serve.mjs';

const out = fileURLToPath(new URL('../.captures/galerie', import.meta.url));
mkdirSync(out, { recursive: true });
const server = await startServer(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const errors = [];
const page = await browser.newPage();
page.on('pageerror', (e) => errors.push(e.message));
page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

await page.setViewport({ width: 1900, height: 1800 });
await page.goto(url, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${out}/accueil.png`, fullPage: true });

const clicked = await page.evaluate(() => {
  const b = [...document.querySelectorAll('#screens button')].find((x) => x.textContent.trim() === 'Classeur');
  b?.click();
  return Boolean(b);
});
await new Promise((r) => setTimeout(r, 3000));
// Chrome sans écran garde parfois une image périmée des iframes : un redimensionnement force le rendu.
await page.setViewport({ width: 1901, height: 1800 });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: `${out}/classeurs.png`, fullPage: true });
const hashes = await page.$$eval('iframe', (fs) => fs.map((f) => f.contentWindow.location.hash));

await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
await page.reload({ waitUntil: 'networkidle0' });
await page.screenshot({ path: `${out}/telephone.png`, fullPage: true });

await browser.close();
server.close();
console.log(errors.length ? errors : 'aucune erreur', '| bouton Classeur :', clicked, '|', hashes.join(' '));
console.log(out);
