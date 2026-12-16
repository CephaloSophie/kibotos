// Vérifie une maquette mobile de Kibôtos : npm --prefix mobile run check -- <id>
// Captures dans mobile/.captures/<id>/ ; code de sortie 1 s'il reste des erreurs.
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { startServer } from '../serve.mjs';

const id = process.argv[2];
if (!id) { console.error('usage : node check-design.mjs <id>'); process.exit(2); }
const SHOTS = fileURLToPath(new URL(`../.captures/${id}`, import.meta.url));
mkdirSync(SHOTS, { recursive: true });

const ROUTES = [
  ['accueil', '#/accueil'], ['menu', '#/accueil?menu=1'], ['series', '#/series'],
  ['classeur', '#/classeur/1'], ['classeur-p4', '#/classeur/4'], ['reglages', '#/classeur/3?reglages=1'],
  ['cartes', '#/cartes'], ['filtres', '#/cartes?filtres=1'], ['carte', '#/carte/51'], ['ajout', '#/ajout'],
];
const VIEWPORTS = [
  { name: '390', width: 390, height: 844, shots: true },
  { name: '360', width: 360, height: 740, shots: false },
  { name: '430', width: 430, height: 932, shots: false },
];

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/mobile/designs/${id}/index.html`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const problems = []; const warnings = []; const shots = [];

async function openPage(vp, reduced = false) {
  const page = await browser.newPage();
  await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`[${vp.name}] console : ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`[${vp.name}] exception : ${e.message}`));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && !u.startsWith('blob:')) problems.push(`lien externe interdit : ${u}`); });
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`[${vp.name}] ${r.status()} ${r.url().replace(/^http:\/\/127\.0\.0\.1:\d+/, '')}`); });
  return page;
}

async function inspect(page, label) {
  return page.evaluate((label) => {
    const out = { label, overflow: 0, broken: [], small: [] };
    out.overflow = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth;
    for (const img of document.images) if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) out.broken.push(img.getAttribute('src'));
    for (const el of document.querySelectorAll('button, a[href], [role=button], input, select, [role=tab], [role=switch], [role=radio], [role=checkbox]')) {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      if (Math.min(r.width, r.height) < 40) out.small.push(`${el.tagName.toLowerCase()}${el.getAttribute('aria-label') ? `[${el.getAttribute('aria-label')}]` : ''} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    out.fontsLoaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
    out.title = document.title;
    return out;
  }, label);
}

for (const vp of VIEWPORTS) {
  const page = await openPage(vp);
  for (const [name, hash] of ROUTES) {
    await page.goto(`${base}${hash}`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    await new Promise((r) => setTimeout(r, 1100));
    const res = await inspect(page, `${vp.name}/${name}`);
    if (res.overflow > 1) problems.push(`[${vp.name}/${name}] débordement horizontal de ${res.overflow} px`);
    if (res.broken.length) problems.push(`[${vp.name}/${name}] images cassées : ${res.broken.slice(0, 3).join(', ')}`);
    if (vp.shots && res.small.length) warnings.push(`[${name}] cibles < 40 px : ${res.small.slice(0, 6).join(' · ')}`);
    if (vp.shots && name === 'accueil') warnings.push(`polices chargées : ${[...new Set(res.fontsLoaded)].join(', ') || 'aucune'}`);
    if (vp.shots) { const f = `${SHOTS}/${name}.png`; await page.screenshot({ path: f }); shots.push(f); }
  }
  // Contrat du classeur : flèche → du clavier = page suivante, et l'adresse suit.
  await page.goto(`${base}#/classeur/1`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 600));
  await page.keyboard.press('ArrowRight');
  await new Promise((r) => setTimeout(r, 900));
  const h = await page.evaluate(() => location.hash);
  if (!h.startsWith('#/classeur/2')) problems.push(`[${vp.name}] ArrowRight sur le classeur ne mène pas à #/classeur/2 (adresse : ${h})`);
  if (vp.shots) { const f = `${SHOTS}/classeur-apres-fleche.png`; await page.screenshot({ path: f }); shots.push(f); }
  await page.close();
}

// Mouvement réduit : rien ne doit casser.
const rp = await openPage(VIEWPORTS[0], true);
await rp.goto(`${base}#/classeur/1`, { waitUntil: 'networkidle0' });
await rp.keyboard.press('ArrowRight');
await new Promise((r) => setTimeout(r, 400));
await rp.close();

await browser.close(); server.close();
const report = { id, problems: [...new Set(problems)], warnings: [...new Set(warnings)], shots };
writeFileSync(`${SHOTS}/rapport.json`, JSON.stringify(report, null, 2));
console.log(`== ${id} : ${report.problems.length} problème(s), ${report.warnings.length} remarque(s)`);
for (const p of report.problems) console.log('  ✗', p);
for (const w of report.warnings) console.log('  ·', w);
console.log(`captures : ${SHOTS}/`);
process.exit(report.problems.length ? 1 : 0);
