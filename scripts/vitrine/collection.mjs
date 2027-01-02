import { mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import path from 'node:path';
// Ces deux-là avant tout module du serveur : ils choisissent la base et le dossier jetables.
import './base-jetable.mjs';
import { col, startServer } from '../../server/test/helpers.js';
import { ObjectId } from '../../node_modules/mongodb/lib/index.js';
import { ROOT } from '../../server/src/core/config/environment.js';
import { AUTRES, quantiteDe } from './possession.mjs';
import { visuelsPrets } from './visuels.mjs';

const LOT = 40;
const COMPTE = { username: 'camille', displayName: 'Camille' };
const JOUR = 86_400_000;
const PLACES = 20;

const numero = (i, total) => `${String(i + 1).padStart(3, '0')}/${String(total).padStart(3, '0')}`;

/** Des dates d'arrivée étalées sur dix mois, toujours les mêmes d'une exécution à l'autre. */
const dateDe = (rang) => new Date(Date.UTC(2026, 11, 28) - ((rang * 7919) % 300) * JOUR).toISOString();

const sansErreur = (reponse, quoi) => {
  if (reponse.status >= 300) throw new Error(`${quoi} : ${reponse.status} ${reponse.text.slice(0, 300)}`);
  return reponse.data;
};

/** Règne Delta telle que le catalogue la connaît, avec les visuels nets. */
function regneDelta(fiches) {
  const { series, cards } = JSON.parse(readFileSync(path.join(ROOT, 'data/serie-103.json'), 'utf8'));
  return {
    series: { name: series.name, code: series.code, setNumber: series.setNumber, printedTotal: 103, releaseDate: series.releaseDate, goals: series.goals },
    cards: cards.map((c) => ({ number: c.number, name: c.name, rarity: c.rarity, priceEur: c.priceEur, versions: c.versions })),
    fichiers: fiches.delta.map((f) => f.fichier),
  };
}

function trentieme(fiches) {
  return {
    series: {
      name: '30ᵉ Anniversaire', code: '30C', setNumber: '30C', printedTotal: 128, releaseDate: '2026-09-16',
      goals: [{ key: 'principal', cards: '1-128' }, { key: 'master', cards: '1-158' }],
    },
    cards: fiches[30].map((f, i) => ({ number: numero(i, 128), name: f.nom, rarity: f.rarete, priceEur: f.prix ?? 0.5, versions: ['Holo'] })),
    fichiers: fiches[30].map((f) => f.fichier),
  };
}

function autre({ nom, code, de: [cle, debut, fin] }, fiches, rang) {
  const cartes = fiches[cle].slice(debut, fin);
  return {
    series: { name: nom, code, setNumber: String(900 + rang), printedTotal: cartes.length },
    cards: cartes.map((f, i) => ({ number: numero(i, cartes.length), name: f.nom, rarity: f.rarete, priceEur: f.prix ?? 0.5, versions: ['Standard'] })),
    fichiers: cartes.map((f) => f.fichier),
  };
}

/** Importe une série, pose ses visuels et la rend au catalogue, comme une vraie. */
async function poserSerie({ client, compte }, { series, cards, fichiers }) {
  const { series: { _id } } = sansErreur(await client.post('/api/series/import', { series, cards }), series.name);
  const seriesId = new ObjectId(_id);
  const dossier = path.join(process.env.KIBOTOS_STORAGE_DIR, String(compte), _id);
  mkdirSync(dossier, { recursive: true });
  fichiers.forEach((fichier, i) => symlinkSync(fichier, path.join(dossier, `${i + 1}.webp`)));
  const image = { $concat: [`media/${compte}/${_id}/`, { $toString: '$index' }, '.webp'] };
  await col.cards().updateMany({ seriesId }, [{ $set: { image, ownerId: null, published: true } }]);
  await col.series().updateOne({ _id: seriesId }, { $set: { ownerId: null, status: 'published' } });
  return _id;
}

/** Ajoute `quantite(n)` exemplaires de la carte n, par lots, comme après une ouverture. */
async function remplir(client, id, quantite) {
  const { cards } = sansErreur(await client.get(`/api/series/${id}/deck`), 'deck');
  const lignes = cards.map((c) => ({ cardId: c.id, quantity: quantite(c.index), acquiredAt: dateDe(c.index) })).filter((l) => l.quantity > 0);
  for (let i = 0; i < lignes.length; i += LOT) {
    sansErreur(await client.post('/api/collection/batches', { lines: lignes.slice(i, i + LOT) }), 'lot');
  }
}

const suivre = async (client, id, reglages) => sansErreur(await client.patch(`/api/series/${id}`, { tracked: true, ...reglages }), 'réglages');

/**
 * La collection montrée par la vitrine, sur un serveur et une base jetables.
 * Rend `{ base, client, series: { delta, 30 }, clesDeSerie, stop }` ; `clesDeSerie` :
 * là où le téléphone retient la série affichée.
 */
export async function demarrerCollection({ visuels }) {
  const fiches = await visuelsPrets(path.resolve(visuels));
  const serveur = await startServer();
  const { client, user } = await serveur.makeUser(COMPTE.username);
  await col.users().updateOne({ _id: user._id }, { $set: { maxBinders: PLACES, displayName: COMPTE.displayName } });
  const qui = { client, compte: user._id };

  const delta = await poserSerie(qui, regneDelta(fiches));
  await suivre(client, delta, {
    theme: 'nuit', starred: [1],
    covers: { 1: { title: 'Règne Delta', show: ['pourcentage', 'cartes'] } },
    binder: { rows: 3, cols: 3, place: 'Étagère du salon' },
  });
  await remplir(client, delta, (n) => quantiteDe('delta', n));

  const trente = await poserSerie(qui, trentieme(fiches));
  await suivre(client, trente, {
    theme: 'ecarlate', starred: [1], goal: 'master',
    covers: { 1: { title: '30ᵉ Anniversaire', show: ['pourcentage', 'cartes'] } },
    binder: { rows: 3, cols: 3, place: 'Étagère du salon' },
  });
  await remplir(client, trente, (n) => quantiteDe('30', n));

  for (const [rang, a] of AUTRES.entries()) {
    const id = await poserSerie(qui, autre(a, fiches, rang));
    await suivre(client, id, { theme: a.theme, covers: { 1: { show: ['pourcentage', 'cartes'] } }, binder: { rows: 3, cols: 3, place: a.lieu } });
    await remplir(client, id, (n) => ((n * 37) % 100 < a.part * 100 ? 1 + Number(n % 11 === 0) : 0));
  }

  return {
    base: serveur.base, client, series: { delta, 30: trente },
    clesDeSerie: ['tout', serveur.category._id].map((categorie) => `kb.serie.${user._id}.${categorie}`),
    stop: () => serveur.stop(),
  };
}
