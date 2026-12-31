import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { col, startServer } from './helpers.js';

const { migrateBoosters, BOOSTER_AVANT_2_0_5, MARQUE_BOOSTERS } = await import('../src/bootstrap/migrations/migrateBoosters.js');

/*
 * Passage à la 2.0.5 : les séries d'avant gardent les 10 cartes différentes par
 * lot qu'avaient toutes les séries ; une seule fois.
 */

let app;
let chef;
let alice;

describe('migration des boosters (2.0.5)', () => {
  before(async () => {
    app = await startServer();
    chef = await app.makeUser('chef', 'superadmin');
    alice = await app.makeUser('alice');
  });
  after(async () => { await app.stop(); });

  it('donne 10 cartes aux séries d\'avant, journalise le catalogue, et ne repasse jamais', async () => {
    const cree = await chef.staff.post('/service/series', {
      categoryId: String(app.category._id), name: 'Ancienne', setNumber: 'ANC', language: 'FR',
    });
    assert.equal(cree.status, 201);
    const catalogue = cree.data._id;
    app.created.series.push(catalogue);
    // Une série d'avant la 2.0.5 n'a pas de champ « booster » du tout.
    await col.series().updateOne({ setNumber: 'ANC' }, { $unset: { booster: '' } });
    assert.equal((await col.series().findOne({ setNumber: 'ANC' })).booster, undefined);
    const privee = await alice.client.post('/api/series/custom', { name: 'Mes cartes à moi' });
    assert.ok([200, 201].includes(privee.status), JSON.stringify(privee.data));

    const passe = await migrateBoosters();
    assert.equal(passe.series, 2);
    assert.deepEqual((await col.series().findOne({ setNumber: 'ANC' })).booster, BOOSTER_AVANT_2_0_5);
    assert.deepEqual((await col.series().findOne({ ownerId: alice.user._id })).booster, BOOSTER_AVANT_2_0_5);

    // Au journal : la série du catalogue, signée « Système » ; jamais la privée.
    const lignes = await col.auditLogs().find({ comment: /2\.0\.5/ }).toArray();
    assert.equal(lignes.length, 1);
    assert.equal(lignes[0].actor.username, 'systeme');
    assert.equal(lignes[0].target.label, 'Ancienne');

    // Remis à « aucun réglage » ensuite : une nouvelle passe n'y touche plus.
    const remis = await chef.staff.patch(`/service/series/${catalogue}`, { booster: null });
    assert.equal(remis.status, 200, JSON.stringify(remis.data));
    const encore = await migrateBoosters();
    assert.deepEqual(encore, { series: 0, deja: true });
    assert.equal((await col.series().findOne({ setNumber: 'ANC' })).booster, null);
    assert.ok(await col.migrations().findOne({ _id: MARQUE_BOOSTERS }));
  });
});
