import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PNG, startServer } from './helpers.js';

/*
 * Ce que l'application mobile demande au serveur : le jeton Bearer, la
 * série d'un seul tenant (« deck »), le CORS de l'application native, les
 * visuels privés par lien signé, et les pages servies sous /mobile/.
 */

const APP_ORIGIN = 'http://localhost';

let app;
let alice;
let bob;
let mobile;
let seriesId;
let cardA;

before(async () => {
  app = await startServer();
  alice = await app.makeUser('alice');
  bob = await app.makeUser('bob');

  const res = await alice.client.post('/api/series/import', {
    categoryId: String(app.category._id),
    series: { setNumber: 'MOB1', name: 'Série du téléphone' },
    cards: [
      { name: 'Carte A', priceEur: 2, imageBase64: PNG },
      { name: 'Carte B', priceEur: 1 },
      { name: 'Carte C' },
    ],
  });
  assert.equal(res.status, 201);
  seriesId = String(res.data.seriesId);

  // Le téléphone : jeton Bearer, aucun cookie, l'origine de l'application native.
  mobile = app.client();
  mobile.headers = { origin: APP_ORIGIN, 'x-kibotos-category': String(app.category._id) };
  const login = await mobile.login('alice', alice.password, { client: 'mobile' });
  assert.ok(login.data.token, 'le jeton est rendu au client mobile');
  assert.equal(mobile.cookie, null, 'pas de cookie pour le client mobile');
});

after(async () => {
  await app?.stop();
});

describe('application mobile', () => {
  it('écrit avec le seul jeton, sans contrôle CSRF', async () => {
    const cards = await mobile.get(`/api/v1/series/${seriesId}/cards`);
    assert.equal(cards.status, 200);
    cardA = cards.data.data.find((c) => c.name === 'Carte A');
    const add = await mobile.post('/api/v1/collection/batches', { lines: [{ cardId: cardA._id, quantity: 3 }] });
    assert.equal(add.status, 201);
    // Un compte neuf a ses listes par défaut : on prend la première.
    const lists = await mobile.get('/api/v1/favorites');
    const liste = (lists.data.data ?? lists.data)[0];
    assert.ok(liste?._id, 'une liste de favoris');
    const put = await mobile.post(`/api/v1/favorites/${liste._id}/cards/${cardA._id}`, {});
    assert.equal(put.status, 200);
  });

  it('rend une série d\'un seul tenant : compteurs, cartes, quantités, favoris', async () => {
    const res = await mobile.get(`/api/v1/series/${seriesId}/deck`);
    assert.equal(res.status, 200);
    const { series, cards, truncated } = res.data;
    assert.equal(truncated, false);
    assert.equal(series.name, 'Série du téléphone');
    assert.equal(series.custom, true);
    assert.equal(series.total, 3);
    assert.equal(series.owned, 1);
    assert.equal(series.ownedQty, 3);
    assert.equal(series.levels.reduce((s, l) => s + l.owned, 0), series.ownedQty, 'somme des niveaux = exemplaires');
    assert.deepEqual(cards.map((c) => c.index), [1, 2, 3], 'dans l\'ordre des numéros');
    const a = cards.find((c) => c.name === 'Carte A');
    assert.equal(a.qty, 3);
    assert.equal(a.favorites.length, 1);
    assert.ok(a.firstAt && a.lastAt);
    assert.equal(cards.find((c) => c.name === 'Carte B').qty, 0);
  });

  it('ne montre pas la série privée d\'un autre : 404', async () => {
    assert.equal((await bob.client.get(`/api/v1/series/${seriesId}/deck`)).status, 404);
  });

  it('signe les visuels privés : une balise <img> n\'envoie pas de jeton', async () => {
    const { cards } = (await mobile.get(`/api/v1/series/${seriesId}/deck`)).data;
    const image = cards.find((c) => c.name === 'Carte A').image;
    assert.match(image, /^media\/.+\?exp=\d+&sig=[\w-]{32}$/);

    const anonyme = app.client();
    const ok = await anonyme.get(`/${image}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get('content-type'), 'image/png');
    assert.equal(ok.headers.get('cross-origin-resource-policy'), 'cross-origin');

    // Le lecteur de cartes compare ces pixels à la caméra : CORS pour l'application seulement.
    const appli = await anonyme.get(`/${image}&kbl=1`, { origin: APP_ORIGIN });
    assert.equal(appli.status, 200);
    assert.equal(appli.headers.get('access-control-allow-origin'), APP_ORIGIN);
    const intrus = await anonyme.get(`/${image}`, { origin: 'https://intrus.example' });
    assert.equal(intrus.headers.get('access-control-allow-origin'), null);

    const [chemin, query] = image.split('?');
    const params = new URLSearchParams(query);
    const sig = params.get('sig');
    const faussee = `${sig.slice(0, -1)}${sig.endsWith('A') ? 'B' : 'A'}`;
    assert.equal((await anonyme.get(`/${chemin}?exp=${params.get('exp')}&sig=${faussee}`)).status, 404, 'signature altérée');
    assert.equal((await anonyme.get(`/${chemin}?exp=${Number(params.get('exp')) + 1}&sig=${sig}`)).status, 404, 'échéance changée');
    assert.equal((await anonyme.get(`/${chemin}?exp=1000&sig=${sig}`)).status, 404, 'lien expiré');
    assert.equal((await anonyme.get(`/${chemin}`)).status, 404, 'sans signature');
  });

  it('répond au CORS de l\'application native, et seulement à elle', async () => {
    const pre = await app.client().req('OPTIONS', '/api/v1/series/tracked', undefined, {
      origin: APP_ORIGIN,
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'authorization,content-type,x-kibotos-category',
    });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), APP_ORIGIN);
    assert.match(pre.headers.get('access-control-allow-headers'), /Authorization/);
    assert.match(pre.headers.get('access-control-allow-methods'), /PATCH/);
    assert.equal(pre.headers.get('access-control-allow-credentials'), null, 'jamais de cookie en CORS');

    const get = await mobile.get('/api/v1/series/tracked');
    assert.equal(get.headers.get('access-control-allow-origin'), APP_ORIGIN);

    const intrus = await app.client().get('/api/v1/health', { origin: 'https://intrus.example' });
    assert.equal(intrus.headers.get('access-control-allow-origin'), null);
  });

  it('sert l\'application web sous /mobile/, sans cache pour le code', async () => {
    const page = await app.client().get('/mobile/');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    assert.match(page.text, /kb\/kb\.js/);
    const kb = await app.client().get('/mobile/kb/kb.js');
    assert.equal(kb.status, 200);
    assert.match(kb.headers.get('cache-control'), /no-cache/);
    for (const theme of ['electrique', 'plante', 'mer', 'sable', 'feu', 'craft', 'arcade']) {
      const t = await app.client().get(`/mobile/themes/${theme}/index.html`);
      assert.equal(t.status, 200, theme);
      assert.match(t.text, new RegExp(`data-theme="${theme}"`), theme);
    }
    assert.equal((await app.client().get('/mobile/absent.js')).status, 404);
  });

  it('ouvre la caméra et le moteur de lecture à /mobile/ seulement', async () => {
    const page = await app.client().get('/mobile/');
    assert.match(page.headers.get('permissions-policy'), /camera=\(self\)/);
    assert.match(page.headers.get('content-security-policy'), /script-src 'self' 'wasm-unsafe-eval'/);
    const moteur = await app.client().get('/mobile/vendor/tesseract/tesseract-core-simd-lstm.wasm');
    assert.equal(moteur.status, 200);
    assert.equal(moteur.headers.get('content-type'), 'application/wasm');
    // Ailleurs, rien ne change : ni caméra, ni WebAssembly.
    const web = await app.client().get('/api/health');
    assert.match(web.headers.get('permissions-policy'), /camera=\(\)/);
    assert.doesNotMatch(web.headers.get('content-security-policy'), /wasm-unsafe-eval/);
  });

  it('n\'ouvre jamais l\'administration au mobile, même à un super administrateur', async () => {
    const chef = await app.makeUser('chef', 'superadmin');
    // Sur le web, avec son cookie, l'administration lui répond.
    assert.equal((await chef.client.get('/api/admin/overview')).status, 200);
    // /api/v1 est l'API du mobile : pas d'administration, cookie ou jeton.
    assert.equal((await chef.client.get('/api/v1/admin/overview')).status, 404);

    const telephone = app.client();
    telephone.headers = { origin: APP_ORIGIN };
    await telephone.login('chef', chef.password, { client: 'mobile' });
    assert.equal((await telephone.get('/api/v1/admin/overview')).status, 404);
    assert.equal((await telephone.get('/api/admin/overview')).status, 404, 'jeton mobile sur /api');
    assert.equal((await telephone.get('/api/admin/users')).status, 404);
    // L'espace collectionneur, lui, reste ouvert.
    assert.equal((await telephone.get('/api/v1/series/tracked')).status, 200);

    // Aucun chemin de l'application vers l'administration ni vers la version web.
    const kb = await app.client().get('/mobile/kb/kb.js');
    assert.doesNotMatch(kb.text, /\/admin/);
    assert.doesNotMatch(kb.text, /href="' \+ esc\(serveur\(\) \+ '\/'\)/);
  });
});
