import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, startServer } from './helpers.js';
import { getDb } from '../src/core/database/connection.js';

/*
 * Chaque page d'un collectionneur, puis ce que MongoDB dit avoir fait : lire
 * une collection entière serait indolore ici, et ruineux avec beaucoup de
 * comptes. Le profileur note le plan de chaque requête ; `COLLSCAN` y veut dire
 * « tout lu ». Les collections de quelques lignes, communes à tous, en sont
 * dispensées : les lire en entier est le plus rapide.
 */
const TINY = new Set(['categories', 'settings', 'migrations', 'economyDays']);

const CARD_SORTS = ['acquired', 'price', 'quantity', 'name', 'series', 'rarity'];
const SERIES_SORTS = ['completion', 'name', 'set', 'value', 'owned', 'release', 'tracked'];

/** Toutes les adresses qu'un collectionneur ouvre, avec chacun de leurs tris et filtres. */
const pagesOf = ({ seriesId, cardId, favoriteId, batchId, identifier }) => [
  '/auth/me', '/auth/sessions', '/categories', '/board', `/board?seriesId=${seriesId}`, `/board?favorite=${favoriteId}`, '/board?tag=salon',
  ...SERIES_SORTS.flatMap((sort) => [`/series?sort=${sort}`, `/series?tracked=true&sort=${sort}`]),
  '/series?q=ess', '/series?status=started', '/series?tracked=true&starred=true', '/series/binders', '/series/tracked', '/series/cards/search?q=carte',
  `/series/${seriesId}`, `/series/${seriesId}/deck`, `/series/${seriesId}/counts`, `/series/${seriesId}/export`,
  ...['all', 'owned', 'missing', 'duplicates', 'favorites', 'tagged'].map((filter) => `/series/${seriesId}/cards?filter=${filter}`),
  ...['index', 'price', 'name', 'quantity', 'acquired'].map((sort) => `/series/${seriesId}/cards?sort=${sort}`),
  `/series/${seriesId}/binder?spread=2`, `/series/${seriesId}/binder?seek=missing&from=1&dir=next&transparent=1`, `/series/${seriesId}/binder?find=Carte%202`,
  ...CARD_SORTS.flatMap((sort) => [`/collection/cards?sort=${sort}`, `/collection/cards?sort=${sort}&dir=asc`]),
  '/collection/cards?filter=duplicates', `/collection/cards?favorite=${favoriteId}`, '/collection/cards?tag=salon', '/collection/cards?q=carte',
  `/collection/cards/${cardId}`, '/collection/summary', '/collection/tags', '/collection/duplicates/facets', '/collection/resolve?ref=1%2F4',
  '/collection/batches', `/collection/batches/${batchId}`, '/collection/export', `/cards/identify?id=${encodeURIComponent(identifier)}`,
  '/favorites', '/stats', '/stats/rarities', '/movements', '/movements?kind=gift', `/movements?seriesId=${seriesId}`, `/movements?cardId=${cardId}`,
  '/inventory/overview', '/inventory/series', '/inventory/issues', '/inventory/sessions',
  ...['all', 'binder', 'extras', 'singles', 'duplicated'].map((scope) => `/inventory/cards?scope=${scope}`),
  '/tradebook', `/tradebook/cards?series=${seriesId}`, '/economy', '/economy/scans', '/economy/operations', `/binders/${seriesId}/export`,
];

describe('aucune page ne lit une collection entière', () => {
  let ctx;
  let client;
  let pages;

  before(async () => {
    ctx = await startServer();
    await getDb().collection('system.profile').drop();
    // Par défaut le profileur ne garde que 1 Mo : les premières pages en sortiraient.
    await getDb().createCollection('system.profile', { capped: true, size: 64 * 1024 * 1024 });
    client = (await ctx.makeUser('camille')).client;
    client.headers['x-kibotos-category'] = String(ctx.category._id);
    const made = await client.post('/api/series/import', {
      series: { name: 'Essai', code: 'ESS', setNumber: 'ESS' }, cards: [1, 2, 3, 4].map((n) => ({ number: `${n}/4`, name: `Carte ${n}`, priceEur: n })),
    });
    const { series } = made.data;
    const cards = (await client.get(`/api/series/${series._id}/cards?sort=index`)).data.data;
    const favoriteId = (await client.get('/api/favorites')).data.data[0]._id;
    const batch = await client.post('/api/collection/batches', {
      lines: cards.slice(0, 3).map((c, i) => ({ cardId: c._id, quantity: i + 1, tags: ['salon'], favoriteIds: [favoriteId] })),
    });
    await client.post('/api/movements', { kind: 'gift', outCardId: cards[2]._id, quantity: 1 });
    const { identifier } = await col.cards().findOne({ identifier: { $type: 'string' } });
    pages = pagesOf({ seriesId: series._id, cardId: cards[0]._id, favoriteId, batchId: batch.data._id, identifier });
  });
  after(async () => {
    await getDb().command({ profile: 0 });
    await getDb().collection('system.profile').drop();
    await ctx.stop();
  });

  it('chez un collectionneur, page par page', async () => {
    await getDb().command({ profile: 2 });
    const unknown = [];
    for (const scope of ['', 'all']) {
      if (scope) client.headers['x-kibotos-category'] = scope;
      for (const page of pages) {
        const { status } = await client.get(`/api${page}`);
        if (status !== 200) unknown.push(`${page} → ${status}`);
      }
    }
    await getDb().command({ profile: 0 });
    assert.deepEqual(unknown, [], 'une adresse de ce test n\'existe pas, ou ne répond plus');

    const seen = await getDb().collection('system.profile').find({ op: { $in: ['query', 'command', 'update'] } }).toArray();
    assert.ok(seen.length > pages.length, 'le profileur n\'a rien noté');
    const whole = seen.filter((q) => /COLLSCAN/.test(q.planSummary ?? '') && !TINY.has(q.ns.split('.').slice(1).join('.')));
    const shown = new Set(whole.map((q) => `${q.ns.split('.').slice(1).join('.')} ${JSON.stringify(q.command.filter ?? q.command.q ?? q.command.pipeline ?? q.command.query ?? {})}`));
    assert.deepEqual([...shown], []);
  });
});
