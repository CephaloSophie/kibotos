/*
 * Les captures et les animations de la vitrine : l'application elle-même, sur
 * une collection de démonstration et une base jetables. Rien n'est dessiné.
 *
 *   node scripts/vitrine/captures.mjs --visuels <dossier> [--seulement <motif>] [--sortie <dossier>] [--brouillon] [--films <dossier>]
 *
 * `--seulement theme-mer` ne refait que les clés qui contiennent ce motif (une
 * expression régulière) ; les autres fichiers restent. `--brouillon` encode vite,
 * sans chercher à tenir le budget ; `--films <dossier>` garde les films sans perte.
 * Demande ffmpeg et le
 * chrome-headless-shell de Playwright, et `client/dist` à jour (npm --prefix
 * client run build).
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { lancerChrome } from './chrome.mjs';
import { demarrerCollection } from './collection.mjs';
import { encoderFilm, encoderImage, ouvrirFilm } from './encodage.mjs';
import { ecrireIndex } from './ecrire-index.mjs';
import { CADENCE, Page } from './page.mjs';
import { SCENES } from './scenes.mjs';

const ENSEMBLE = 3;
/** Ce qui précède la boucle et se fond dans sa fin : un tiers de seconde. */
const AMORCE = CADENCE / 3;

const { values: options } = parseArgs({
  options: {
    visuels: { type: 'string', default: path.join(os.tmpdir(), 'kibotos-visuels') },
    films: { type: 'string' },
    brouillon: { type: 'boolean', default: false },
    seulement: { type: 'string', default: '.' },
    sortie: { type: 'string', default: fileURLToPath(new URL('../../client/src/vitrine/captures/', import.meta.url)) },
  },
});

/** Ce que le navigateur sait avant d'ouvrir la page : la série affichée sur le téléphone, et ce que la scène demande. */
const souvenirsDe = (scene, collection) => ({
  ...Object.fromEntries(scene.serie ? collection.clesDeSerie.map((cle) => [cle, collection.series[scene.serie]]) : []),
  ...scene.souvenirs?.(collection.series),
});

async function ouvrir(chrome, scene, collection) {
  const page = await new Page(await chrome.onglet(scene.ecran.largeur, scene.ecran.hauteur))
    .preparer({ ...scene.ecran, cookie: collection.client.cookie, base: collection.base });
  await page.session.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `for (const [cle, valeur] of Object.entries(${JSON.stringify(souvenirsDe(scene, collection))})) localStorage.setItem(cle, valeur);`,
  });
  await page.aller(typeof scene.adresse === 'function' ? scene.adresse(collection.series) : scene.adresse);
  await page.jusqua(scene.pret);
  await page.avancer(900);
  await scene.avant?.(page);
  await page.jusqua(() => [...document.images].every((i) => i.complete || i.loading === 'lazy'));
  await page.avancer(scene.repos ?? 900);
  return page;
}

/** Joue la scène image par image ; rend le nombre d'images du film. */
async function filmer(page, scene, fichier) {
  const sortie = ouvrirFilm(fichier, scene.largeur);
  let images = 0;
  const film = async (ms) => {
    for (let i = Math.round((ms / 1000) * CADENCE); i > 0; i -= 1) {
      await sortie.image(await page.image({ capture: true, reseau: true }));
      images += 1;
    }
  };
  await film(700);
  await scene.film(page, film);
  await sortie.fermer();
  return images;
}

async function capturer(scene, { chrome, collection, travail }) {
  const debut = Date.now();
  const page = await ouvrir(chrome, scene, collection);
  let dit;
  let suite = Promise.resolve();
  if (scene.photo) {
    const { ko, qualite } = await encoderImage(await page.image({ capture: true }), options.sortie, scene.cle, scene);
    dit = `image · ${ko} ko (qualité ${qualite})`;
  } else {
    const fichier = path.join(travail, `${scene.cle}.mkv`);
    const images = await filmer(page, scene, fichier);
    dit = `${((images - AMORCE) / CADENCE).toFixed(1)} s`;
    suite = encoderFilm(fichier, options.sortie, scene.cle, { images, amorce: AMORCE, budget: scene.budget, brouillon: options.brouillon })
      .then(({ ko, tenu }) => console.log(`  ${scene.cle} · ${ko} ko (${tenu})`));
  }
  if (page.erreurs.length) console.warn(`  ${scene.cle} · erreurs de la page : ${page.erreurs.join(' | ').slice(0, 300)}`);
  await page.fermer();
  console.log(`${scene.cle} · ${dit} · ${Math.round((Date.now() - debut) / 100) / 10} s`);
  return { suite };
}

const voulues = SCENES.filter(({ cle }) => new RegExp(options.seulement).test(cle));
mkdirSync(options.sortie, { recursive: true });
const travail = options.films ?? mkdtempSync(path.join(os.tmpdir(), 'kibotos-films-'));
mkdirSync(travail, { recursive: true });
const collection = await demarrerCollection(options);
const echecs = [];
const encodages = [];
await Promise.all(Array.from({ length: Math.min(ENSEMBLE, voulues.length) }, async () => {
  const chrome = await lancerChrome();
  while (voulues.length) {
    const scene = voulues.shift();
    try {
      const { suite } = await capturer(scene, { chrome, collection, travail });
      // L'encodage suit de son côté : la page d'après n'attend pas.
      encodages.push(suite.catch((erreur) => { echecs.push(scene.cle); console.error(`${scene.cle} · ${erreur.message}`); }));
    } catch (erreur) {
      echecs.push(scene.cle);
      console.error(`${scene.cle} · ${erreur.stack}`);
    }
  }
  await chrome.fermer();
}));
await collection.stop();
await Promise.all(encodages);
if (!options.films) rmSync(travail, { recursive: true, force: true });
await ecrireIndex(options.sortie, SCENES.map(({ cle }) => cle));
if (echecs.length) { console.error(`Manquent : ${echecs.join(', ')}`); process.exitCode = 1; }
