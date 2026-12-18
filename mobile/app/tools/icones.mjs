// Icône du lanceur et écran de démarrage Android, tirés de www/kb/icone.svg.
// À relancer après un changement de l'icône : node tools/icones.mjs
// Le rendu passe par Chrome (puppeteer-core des maquettes, déjà installé).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from '../../node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RES = path.join(ICI, '../android/app/src/main/res');
const FOND = '#14161d';
const OR = '#f5b83d';
const svg = readFileSync(path.join(ICI, '../www/kb/icone.svg'), 'utf8');
const K = svg.match(/<path[^>]*>/)[0];
const DEGRADE = svg.match(/<defs>.*<\/defs>/s)[0];

const DENSITES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const travaux = [];
for (const [d, f] of Object.entries(DENSITES)) {
  const n = Math.round(48 * f);
  travaux.push([`mipmap-${d}/ic_launcher.png`, n, n, svg]);
  travaux.push([`mipmap-${d}/ic_launcher_round.png`, n, n,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${DEGRADE}<circle cx="32" cy="32" r="32" fill="url(#g)"/><g transform="translate(3.2 3.2) scale(.9)">${K}</g></svg>`]);
  // Icône adaptative : 108 dp, dont seuls les 66 du centre sont sûrs ; le fond
  // (couleur ic_launcher_background) porte l'or, l'avant-plan la seule lettre.
  const m = Math.round(108 * f);
  travaux.push([`mipmap-${d}/ic_launcher_foreground.png`, m, m,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><g transform="translate(18 18) scale(1.125)">${K}</g></svg>`]);
}
const ECRANS = {
  drawable: [480, 320],
  'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720],
  'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280],
  'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800], 'drawable-port-xhdpi': [720, 1280],
  'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920],
};
for (const [dossier, [l, h]] of Object.entries(ECRANS)) {
  const c = Math.round(Math.min(l, h) * 0.28);
  travaux.push([`${dossier}/splash.png`, l, h,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${h}"><rect width="${l}" height="${h}" fill="${FOND}"/><svg x="${(l - c) / 2}" y="${(h - c) / 2}" width="${c}" height="${c}" viewBox="0 0 64 64">${svg.replace(/<svg[^>]*>|<\/svg>/g, '')}</svg></svg>`]);
}

const navigateur = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const page = await navigateur.newPage();
for (const [fichier, l, h, contenu] of travaux) {
  await page.setViewport({ width: l, height: h });
  await page.setContent(`<html><body style="margin:0;background:transparent">${contenu.replace('<svg', `<svg width="${l}" height="${h}" style="display:block"`)}</body></html>`);
  await page.screenshot({ path: path.join(RES, fichier), omitBackground: true, clip: { x: 0, y: 0, width: l, height: h } });
}
await navigateur.close();

const couleur = path.join(RES, 'values/ic_launcher_background.xml');
writeFileSync(couleur, readFileSync(couleur, 'utf8').replace(/#[0-9A-Fa-f]{6}/, OR.toUpperCase()));
console.log(`${travaux.length} images écrites dans android/app/src/main/res`);
