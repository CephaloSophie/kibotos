import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startServer } from '../server/test/helpers.js';
import { DESKTOP, openBrowser, PHONE } from './support/browser.mjs';
import { openLegibility } from './support/legibility.mjs';
import { giveRoom } from './support/library.mjs';

const TOUCH = { hasTouch: true, isMobile: true };
const LYING = { viewport: { width: 844, height: 390 }, ...TOUCH };
const TABLET = { viewport: { width: 820, height: 1180 }, ...TOUCH };
/** Un doigt demande 40 px ; une souris, 28. */
const FINGER = 40;
const MOUSE = 28;

/** Chaque format, chaque modèle et chaque mode au moins une fois ; les couples les plus différents. */
const VIEWS = [
  ['ordinateur, Studio sombre', DESKTOP, 'studio', 'dark'],
  ['ordinateur, Atelier clair', DESKTOP, 'atelier', 'light'],
  ['téléphone, Studio clair', PHONE, 'studio', 'light'],
  ['téléphone, Atelier sombre', PHONE, 'atelier', 'dark'],
  ['téléphone couché, Studio sombre', LYING, 'studio', 'dark'],
  ['tablette, Atelier clair', TABLET, 'atelier', 'light'],
];

const PAGES = [
  '/', '/mes-series', '/mes-series?vue=ensemble', '/series', '/collection', '/doublons', '/favoris', '/carnet', '/inventaire',
  '/echanges', '/historique', '/import', '/fonctionnalites', '/boutique', '/compte',
];

const CARDS = 24;
const SERIES = {
  series: { name: 'Série d’essai', code: 'ESS', setNumber: '024', totalCards: CARDS, goals: [{ key: 'principal', cards: '1-20' }, { key: 'master', cards: '*', versions: ['Standard', 'Reverse'] }] },
  cards: Array.from({ length: CARDS }, (_, i) => ({ number: `${String(i + 1).padStart(3, '0')}/024`, name: `Carte ${i + 1}`, priceEur: i + 1, rarity: i % 5 ? 'Commune' : 'Rare', versions: ['Standard', 'Reverse'] })),
};

let kibotos;
let browser;
let legibility;
let seriesId;
let password;

/** Une collection qui montre un peu de tout : trouvées, en double, manquantes, offertes, en favori. */
async function fillCollection() {
  const made = await kibotos.makeUser('camille');
  const { client } = made;
  ({ password } = made);
  await giveRoom('camille');
  const imported = await client.post('/api/series/import', SERIES);
  assert.equal(imported.status, 201, imported.text);
  seriesId = imported.data.series._id;
  assert.equal((await client.patch(`/api/series/${seriesId}`, { tracked: true, runs: 2, goal: 'principal' })).status, 200);
  const cards = (await client.get(`/api/series/${seriesId}/cards?sort=index`)).data.data;
  const favorite = (await client.get('/api/favorites')).data.data[0]._id;
  const lines = cards.slice(0, 14).map((c, i) => ({ cardId: c._id, quantity: i % 3 + 1, tags: i % 4 ? [] : ['salon'], favoriteIds: i % 5 ? [] : [favorite] }));
  assert.equal((await client.post('/api/collection/batches', { lines })).status, 201);
  assert.equal((await client.post('/api/movements', { kind: 'gift', outCardId: cards[2]._id, quantity: 1, person: 'Noa' })).status, 201);
}

before(async () => {
  kibotos = await startServer();
  await fillCollection();
  browser = await openBrowser();
  legibility = await openLegibility(browser);
});
after(async () => { await legibility?.close(); await browser?.close(); await kibotos?.stop(); });

describe('le web se lit et se touche', { concurrency: true }, () => {
  for (const [name, device, template, mode] of VIEWS) it(name, async () => {
    const { page, context, errors } = await browser.page(kibotos.base, { ...device, colorScheme: mode });
    await context.request.post('/api/auth/login', { data: { username: 'camille', password }, headers: { origin: kibotos.base } });
    await context.addInitScript(([t, m]) => { localStorage.setItem('template', t); localStorage.setItem('theme', m); }, [template, mode]);
    const found = {};
    for (const path of [...PAGES, `/series/${seriesId}`, `/series/${seriesId}?vue=classeur`, `/series/${seriesId}?vue=tableau`]) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const defects = [
        ...await legibility.defects(page, { minTarget: device === DESKTOP ? MOUSE : FINGER }),
        ...await legibility.buriedAtEnd(page),
      ];
      if (defects.length) found[path] = defects;
    }
    assert.deepEqual([found, errors], [{}, []]);
    await context.close();
  });
});
