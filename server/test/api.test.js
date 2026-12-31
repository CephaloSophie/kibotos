import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { PNG, actorHeader, col, reviewerOf, startServer } from './helpers.js';

/*
 * Parcours complet de l'API, sur une base jetable : comptes et sessions,
 * rôles, circuit de validation, prix, journal, séries privées, isolement des
 * collections, classeurs.
 */

let app;
let superadmin;
let admin;
let editor;
let editor2;
let alice;
let bob;

before(async () => {
  app = await startServer();
  superadmin = await app.makeUser('sophie', 'superadmin');
  admin = await app.makeUser('adam', 'admin');
  editor = await app.makeUser('eva', 'editor');
  editor2 = await app.makeUser('emile', 'editor');
  alice = await app.makeUser('alice');
  bob = await app.makeUser('bob');
});

after(async () => {
  await app?.stop();
});

const catId = () => String(app.category._id);

describe('authentification', () => {
  it('refuse l\'API sans session', async () => {
    const res = await app.client().get('/api/series');
    assert.equal(res.status, 401);
  });

  it('inscrit, connecte et déconnecte un collectionneur', async () => {
    const c = app.client();
    const reg = await c.post('/api/auth/register', { username: 'carla', password: 'un-mot-de-passe' });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'user');
    assert.equal(reg.data.user.passwordHash, undefined, 'l\'empreinte ne sort jamais');
    assert.ok(c.cookie, 'cookie de session posé');

    const me = await c.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.data.user.username, 'carla');

    const favs = await c.get('/api/favorites');
    assert.equal(favs.data.data.length, 3, 'trois listes de favoris de départ');

    await c.post('/api/auth/logout');
    assert.equal((await c.get('/api/auth/me')).status, 401);
  });

  it('refuse un identifiant déjà pris et un mot de passe trop court', async () => {
    const c = app.client();
    assert.equal((await c.post('/api/auth/register', { username: 'alice', password: 'un-mot-de-passe' })).status, 409);
    assert.equal((await c.post('/api/auth/register', { username: 'dora', password: 'court' })).status, 400);
  });

  it('même message pour un compte inconnu et un mauvais mot de passe', async () => {
    const c = app.client();
    const a = await c.post('/api/auth/login', { username: 'alice', password: 'faux-mot-de-passe' });
    const b = await c.post('/api/auth/login', { username: 'personne', password: 'faux-mot-de-passe' });
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.equal(a.data.error, b.data.error);
  });

  it('freine les tentatives répétées', async () => {
    const c = app.client();
    const statuses = [];
    for (let i = 0; i < 11; i++) {
      statuses.push((await c.post('/api/auth/login', { username: 'cible', password: `essai-${i}-xx` })).status);
    }
    assert.deepEqual(statuses.slice(0, 10), Array(10).fill(401));
    assert.equal(statuses[10], 429);
  });

  it('donne un jeton au client mobile, utilisable sur /api/v1', async () => {
    const c = app.client();
    const res = await c.post('/api/auth/login', { username: 'alice', password: alice.password, client: 'mobile' });
    assert.equal(res.status, 200);
    assert.ok(res.data.token);
    assert.equal(res.headers.getSetCookie().length, 0, 'pas de cookie pour le mobile');
    c.cookie = null;
    c.token = res.data.token;
    const me = await c.get('/api/v1/auth/me');
    assert.equal(me.data.user.username, 'alice');
    // Un jeton ne part jamais tout seul : pas de contrôle d'origine.
    const fav = await c.post('/api/v1/favorites', { name: 'Depuis le mobile' }, { origin: 'http://ailleurs.example' });
    assert.equal(fav.status, 201);
  });

  it('bloque une écriture par cookie venue d\'un autre site', async () => {
    const r1 = await alice.client.post('/api/favorites', { name: 'Piège' }, { origin: 'http://ailleurs.example' });
    assert.equal(r1.status, 403);
    const r2 = await alice.client.post('/api/favorites', { name: 'Piège' }, { 'sec-fetch-site': 'cross-site' });
    assert.equal(r2.status, 403);
    const r3 = await alice.client.post('/api/favorites', { name: 'Légitime' }, { 'sec-fetch-site': 'same-origin' });
    assert.equal(r3.status, 201);
  });

  it('change le mot de passe et ferme les autres sessions', async () => {
    const other = app.client();
    await other.login('bob', bob.password);
    const res = await bob.client.post('/api/auth/password', { currentPassword: bob.password, newPassword: 'nouveau-secret-1' });
    assert.equal(res.status, 200);
    assert.equal((await other.get('/api/auth/me')).status, 401, 'l\'autre appareil est déconnecté');
    assert.equal((await bob.client.get('/api/auth/me')).status, 200, 'la session courante reste ouverte');
    bob.password = 'nouveau-secret-1';
  });
});

describe('rôles', () => {
  it('n\'expose l\'administration à personne sur l\'API publique', async () => {
    for (const qui of [alice, superadmin]) {
      for (const url of ['/api/admin/overview', '/api/v1/admin/overview', '/api/service/overview', '/service/overview']) {
        const res = await qui.client.get(url);
        assert.ok(res.status === 404 || !String(res.text).startsWith('{'), `${url} : ${res.status}`);
      }
    }
  });

  it('ferme le canal de service sans la bonne clé, ou sans auteur', async () => {
    const appel = (headers) => fetch(`${app.serviceBase}/service/overview`, { headers }).then((r) => r.status);
    const cle = process.env.KIBOTOS_SERVICE_KEY;
    assert.equal(await appel({}), 401);
    assert.equal(await appel({ 'x-kibotos-service-key': `${cle}x`, 'x-kibotos-actor': actorHeader(superadmin.user) }), 401);
    assert.equal(await appel({ 'x-kibotos-service-key': cle }), 400);
    assert.equal(await appel({ 'x-kibotos-service-key': cle, 'x-kibotos-actor': actorHeader(alice.user) }), 400, 'un collectionneur n\'est pas de l\'équipe');
    assert.equal(await appel({ 'x-kibotos-service-key': cle, 'x-kibotos-actor': actorHeader(editor.user) }), 200);
  });

  it('ouvre le canal aux contributeurs, pas la gestion des comptes', async () => {
    assert.equal((await editor.staff.get('/service/overview')).status, 200);
    assert.equal((await editor.staff.get('/service/players')).status, 403);
    assert.equal((await admin.staff.get('/service/players')).status, 403);
    assert.equal((await superadmin.staff.get('/service/players')).status, 200);
  });

  it('un compte désactivé est déconnecté aussitôt', async () => {
    const c = app.client();
    await c.login('bob', bob.password);
    const off = await superadmin.staff.patch(`/service/players/${bob.user._id}`, { status: 'disabled' });
    assert.equal(off.status, 200);
    assert.equal((await c.get('/api/auth/me')).status, 401);
    assert.equal((await app.client().post('/api/auth/login', { username: 'bob', password: bob.password })).status, 403);
    await superadmin.staff.patch(`/service/players/${bob.user._id}`, { status: 'active' });
    await bob.client.login('bob', bob.password);
  });
});

describe('circuit de validation d\'une série', () => {
  let seriesId;
  let cardId;
  let reviewId;

  it('un contributeur crée un brouillon et y ajoute des cartes', async () => {
    const res = await editor.staff.post('/service/series', {
      categoryId: catId(), name: 'Aube de test', setNumber: 'AUB', language: 'FR',
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.status, 'draft');
    assert.equal(res.data.createdBy.displayName, 'Eva');
    seriesId = res.data._id;
    app.created.series.push(seriesId);

    const c1 = await editor.staff.post(`/service/series/${seriesId}/cards`, {
      name: 'Pikachu de test', basePriceEur: 1, rarity: 'Commune', imageBase64: PNG,
    });
    assert.equal(c1.status, 201);
    assert.equal(c1.data.priceEur, 1.6, 'valeur retenue = prix source + 60 %');
    assert.match(c1.data.image, /^images\/s\//);
    cardId = c1.data._id;
    const c2 = await editor.staff.post(`/service/series/${seriesId}/cards`, { name: 'Salamèche de test', rarity: 'Rare' });
    assert.equal(c2.status, 201);

    const list = await editor.staff.get(`/service/series/${seriesId}/cards?rarity=Rare`);
    assert.equal(list.data.data.length, 1);
    assert.equal(list.data.data[0].name, 'Salamèche de test');
  });

  it('rejette un visuel qui n\'est pas une image', async () => {
    const fake = `data:image/png;base64,${Buffer.from('<svg onload=alert(1)>').toString('base64')}`;
    const res = await editor.staff.post(`/service/series/${seriesId}/cards`, { name: 'Piège', imageBase64: fake });
    assert.equal(res.status, 400);
  });

  it('un brouillon reste invisible des collectionneurs', async () => {
    assert.equal((await alice.client.get(`/api/series/${seriesId}`)).status, 404);
  });

  it('on envoie à un rôle supérieur, jamais à un pair', async () => {
    const partial = await editor.staff.post(`/service/series/${seriesId}/submit`, { assignedTo: String(admin.user._id) });
    assert.equal(partial.status, 400, 'un identifiant seul ne dit pas le rôle');
    const absent = await editor.staff.post(`/service/series/${seriesId}/submit`, { assignedTo: { ...reviewerOf(admin), status: 'disabled' } });
    assert.equal(absent.status, 400, 'un membre désactivé ne valide pas');

    const toPeer = await editor.staff.post(`/service/series/${seriesId}/submit`, { assignedTo: reviewerOf(editor2) });
    assert.equal(toPeer.status, 400);

    const ok = await editor.staff.post(`/service/series/${seriesId}/submit`, { assignedTo: reviewerOf(admin), message: 'Prête' });
    assert.equal(ok.status, 201);
    reviewId = ok.data._id;
  });

  it('l\'envoi arrive chez la personne assignée, et seulement elle', async () => {
    const box = await admin.staff.get('/service/reviews?box=assigned');
    assert.equal(box.data.pendingForMe, 1);
    assert.equal(box.data.data[0].submittedBy.displayName, 'Eva');

    const editAttempt = await editor.staff.patch(`/service/series/${seriesId}`, { name: 'Changée' });
    assert.equal(editAttempt.status, 403, 'en validation, l\'auteur ne modifie plus');

    const noComment = await admin.staff.post(`/service/reviews/${reviewId}/reject`, {});
    assert.equal(noComment.status, 400, 'un refus se justifie');
  });

  it('refusée, corrigée, renvoyée, puis validée', async () => {
    const rej = await admin.staff.post(`/service/reviews/${reviewId}/reject`, { comment: 'Ajoutez la date de sortie' });
    assert.equal(rej.status, 200);
    const s1 = await editor.staff.get(`/service/series/${seriesId}`);
    assert.equal(s1.data.status, 'rejected');
    assert.equal(s1.data.rejection.comment, 'Ajoutez la date de sortie');

    assert.equal((await editor.staff.patch(`/service/series/${seriesId}`, { releaseDate: '2026-01-15' })).status, 200);
    const again = await editor.staff.post(`/service/series/${seriesId}/submit`, { assignedTo: reviewerOf(admin) });
    assert.equal(again.status, 201);

    const selfApprove = await editor.staff.post(`/service/reviews/${again.data._id}/approve`);
    assert.equal(selfApprove.status, 403);

    const ok = await admin.staff.post(`/service/reviews/${again.data._id}/approve`, { comment: 'Parfait' });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.decidedBy.displayName, 'Adam');

    const visible = await alice.client.get(`/api/series/${seriesId}`);
    assert.equal(visible.status, 200);
    assert.equal(visible.data.totalCards, 2);
  });

  it('une série publiée ne se modifie plus que par le super administrateur', async () => {
    assert.equal((await editor.staff.patch(`/service/series/${seriesId}`, { name: 'X' })).status, 403);
    assert.equal((await admin.staff.patch(`/service/series/${seriesId}`, { name: 'X' })).status, 403);
    assert.equal((await admin.staff.patch(`/service/series/cards/${cardId}`, { basePriceEur: 10 })).status, 403);
  });

  it('un prix changé se propage aux collections et au journal', async () => {
    const add = await alice.client.post('/api/collection/batches', { lines: [{ cardId, quantity: 2 }] });
    assert.equal(add.status, 201);

    const res = await superadmin.staff.patch(`/service/series/cards/${cardId}`, { basePriceEur: 10 });
    assert.equal(res.status, 200);
    assert.equal(res.data.priceEur, 16);
    assert.equal(res.data.collectors, 1);
    assert.equal(res.data.updatedBy.displayName, 'Sophie');

    const item = await col.items().findOne({ cardId: new ObjectId(res.data._id) });
    assert.equal(item.card.priceEur, 16, 'instantané de la collection mis à jour');

    const state = await col.userSeries().findOne({ userId: alice.user._id, seriesId: item.seriesId });
    assert.equal(state.stats.valueEur, 32, 'valeur de la série recalculée pour le collectionneur');

    const log = await admin.staff.get('/service/audit?type=card&action=card.price');
    const entry = log.data.data[0];
    assert.equal(entry.actor.displayName, 'Sophie');
    assert.deepEqual(entry.changes, [{ field: 'basePriceEur', from: 1, to: 10 }]);
    assert.ok(new Date(entry.at).getTime() > 0, 'date et heure de la modification');
  });

  it('une série possédée ne se supprime pas', async () => {
    assert.equal((await superadmin.staff.del(`/service/series/${seriesId}`)).status, 409);
  });

  it('un contributeur ne lit que ses propres actions au journal', async () => {
    const own = await editor.staff.get('/service/audit');
    assert.ok(own.data.data.length > 0);
    assert.ok(own.data.data.every((e) => e.actor.username === 'eva'));
  });

  it('l\'auteur peut retirer un envoi avant décision', async () => {
    const draft = await editor.staff.post('/service/series', { categoryId: catId(), name: 'Retirée', setNumber: 'RET' });
    app.created.series.push(draft.data._id);
    await editor.staff.post(`/service/series/${draft.data._id}/cards`, { name: 'Une carte' });
    await editor.staff.post(`/service/series/${draft.data._id}/submit`, { assignedTo: reviewerOf(superadmin) });
    const w = await editor.staff.post(`/service/series/${draft.data._id}/withdraw`);
    assert.equal(w.status, 200);
    const s = await editor.staff.get(`/service/series/${draft.data._id}`);
    assert.equal(s.data.status, 'draft');
  });

  it('import JSON d\'une série au catalogue, en brouillon', async () => {
    const res = await editor.staff.post('/service/series/import', {
      categoryId: catId(),
      series: { setNumber: 'IMP', name: 'Importée', language: 'FR' },
      cards: [
        { number: '001/002', name: 'Bulbizarre', priceEur: 2, imageBase64: PNG },
        { number: '002/002', name: 'Herbizarre', priceEur: 3 },
      ],
    });
    assert.equal(res.status, 201);
    app.created.series.push(res.data.seriesId);
    assert.equal(res.data.series.status, 'draft');
    assert.equal(res.data.imagesFromBase64, 1);
    assert.equal((await alice.client.get(`/api/series/${res.data.seriesId}`)).status, 404);
  });
});

describe('catégories', () => {
  let categoryId;

  it('un contributeur propose, seul un super administrateur valide', async () => {
    const res = await editor.staff.post('/service/categories', { name: 'One Piece', icon: '🏴‍☠️' });
    assert.equal(res.status, 201);
    assert.equal(res.data.status, 'draft');
    categoryId = res.data._id;

    const toAdmin = await editor.staff.post(`/service/categories/${categoryId}/submit`, { assignedTo: reviewerOf(admin) });
    assert.equal(toAdmin.status, 400);

    const sent = await editor.staff.post(`/service/categories/${categoryId}/submit`, { assignedTo: reviewerOf(superadmin) });
    assert.equal(sent.status, 201);

    assert.equal((await admin.staff.post(`/service/reviews/${sent.data._id}/approve`)).status, 403);
    assert.equal((await superadmin.staff.post(`/service/reviews/${sent.data._id}/approve`)).status, 200);

    const list = await alice.client.get('/api/categories');
    assert.ok(list.data.data.some((c) => c.slug === 'one-piece'));
  });

  it('chaque collectionneur choisit ses catégories et passe de l\'une à l\'autre', async () => {
    const add = await alice.client.patch('/api/auth/me', { categoryIds: [catId(), categoryId], activeCategoryId: categoryId });
    assert.equal(add.status, 200);
    assert.equal(String(add.data.user.activeCategoryId), categoryId);

    // Dans One Piece, la collection d'Alice est vide ; dans Pokémon, elle a 2 exemplaires.
    const op = await alice.client.get('/api/collection/summary', { 'x-kibotos-category': categoryId });
    const pk = await alice.client.get('/api/collection/summary', { 'x-kibotos-category': catId() });
    assert.equal(op.data.copies, 0);
    assert.equal(pk.data.copies, 2);
  });

  it('le super administrateur crée et publie d\'un coup', async () => {
    const res = await superadmin.staff.post('/service/categories', { name: 'Football' });
    assert.equal(res.data.status, 'published');
  });
});

describe('séries privées et isolement', () => {
  let privateId;
  let privateCard;

  it('un collectionneur importe sa propre série, avec ses visuels', async () => {
    const res = await alice.client.post('/api/series/import', {
      categoryId: catId(),
      series: { setNumber: 'MOI1', name: 'Ma série à moi' },
      cards: [
        { name: 'Carte perso A', priceEur: 1, imageBase64: PNG },
        { name: 'Carte perso B' },
      ],
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.private, true);
    privateId = String(res.data.seriesId);

    const cards = await alice.client.get(`/api/series/${privateId}/cards`);
    privateCard = cards.data.data.find((c) => c.name === 'Carte perso A');
    assert.match(privateCard.image, /^media\//);
  });

  it('elle reste invisible des autres, visuels compris', async () => {
    assert.equal((await bob.client.get(`/api/series/${privateId}`)).status, 404);
    assert.equal((await admin.staff.get(`/service/series/${privateId}`)).status, 404, 'ni au catalogue de l\'administration');
    assert.equal((await bob.client.get(`/${privateCard.image}`)).status, 404);
    assert.equal((await app.client().get(`/${privateCard.image}`)).status, 404);
    const own = await alice.client.get(`/${privateCard.image}`);
    assert.equal(own.status, 200);
    assert.equal(own.headers.get('content-type'), 'image/png');

    const search = await bob.client.get('/api/series/cards/search?q=perso');
    assert.equal((search.data.data ?? []).length, 0);
    const add = await bob.client.post('/api/collection/batches', { lines: [{ cardId: privateCard._id, quantity: 1 }] });
    assert.equal(add.status, 404);
  });

  it('les collections ne se mélangent pas', async () => {
    const mine = await alice.client.get('/api/collection/cards');
    const theirs = await bob.client.get('/api/collection/cards');
    assert.ok(mine.data.data.length > 0);
    assert.equal(theirs.data.data.length, 0);

    const favs = await alice.client.get('/api/favorites');
    const foreign = favs.data.data[0]._id;
    assert.equal((await bob.client.del(`/api/favorites/${foreign}`)).status, 404);
  });

  it('un classeur s\'exporte et se recharge chez un autre compte', async () => {
    await alice.client.post('/api/collection/batches', { lines: [{ cardId: privateCard._id, quantity: 3 }] });
    await alice.client.patch(`/api/series/${privateId}`, { alias: 'Mon trésor', runs: 2 });

    const exp = await alice.client.get(`/api/binders/${privateId}/export?images=1`);
    assert.equal(exp.status, 200);
    const binder = exp.data;
    assert.equal(binder.format, 'kibotos-binder/1');
    assert.equal(binder.series.private, true);
    assert.ok(binder.definition.cards[0].imageBase64.startsWith('data:image/png;base64,'));
    assert.equal(binder.cards.find((c) => c.name === 'Carte perso A').quantity, 3);

    const imp = await bob.client.post('/api/binders/import', { binder });
    assert.equal(imp.status, 201);
    assert.equal(imp.data.createdSeries, true);
    assert.equal(imp.data.copies, 3);
    assert.notEqual(String(imp.data.seriesId), privateId, 'Bob a sa propre copie, privée');

    const again = await bob.client.post('/api/binders/import', { binder });
    assert.equal(again.data.copies, 0, 'recharger le même classeur ne double rien');

    const settings = await bob.client.get(`/api/series/${imp.data.seriesId}`);
    assert.equal(settings.data.alias, 'Mon trésor');
    assert.equal(settings.data.runs, 2);
    assert.equal((await alice.client.get(`/api/series/${imp.data.seriesId}`)).status, 404);
  });

  it('un fichier qui n\'est pas un classeur est refusé en bloc', async () => {
    const res = await bob.client.post('/api/binders/import', { format: 'autre', series: {}, cards: [] });
    assert.equal(res.status, 400);
  });

  it('export et import de la collection entière, par compte', async () => {
    const exp = await alice.client.get('/api/collection/export');
    assert.equal(exp.status, 200);
    assert.equal(exp.data.format, 'pokedex-collection/1');
    assert.equal(exp.data.owner.username, 'alice');
    assert.ok(exp.data.cards.every((c) => c.category === 'pokemon'));
  });

  it('seul le propriétaire supprime sa série privée', async () => {
    assert.equal((await bob.client.del(`/api/series/${privateId}`)).status, 404);
    assert.equal((await alice.client.del(`/api/series/${privateId}`)).status, 200);
  });
});

describe('santé', () => {
  it('répond sur /api et /api/v1', async () => {
    for (const p of ['/api/health', '/api/v1/health']) {
      const res = await app.client().get(p);
      assert.equal(res.status, 200);
      assert.equal(res.data.db, true);
    }
  });

  it('pose les en-têtes de sécurité', async () => {
    const res = await app.client().get('/api/health');
    assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  });
});
