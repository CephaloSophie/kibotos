import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { atLevel } from '../../src/features/cards/domain/atLevel.js';
import { marketPrice } from '../../src/features/cards/domain/marketPrice.js';
import { levelsAvailable, levelStats, nickname } from '../../src/features/series/domain/levels.js';
import { seriesMeasures } from '../../src/features/series/domain/seriesMeasures.js';
import { previewOf, settingsDraft, settingsPatch } from '../../src/features/series/domain/settingsDraft.js';

const serie = (over = {}) => ({
  name: 'Règne Delta', totalCards: 100, runs: 2, tracked: true, custom: false,
  stats: { ownedQty: 7, singles: 1, levels: [{ level: 1, owned: 4, missing: 96, valueEur: 8 }] },
  ...over,
});

describe('niveaux d’une série', () => {
  it('le 2ᵉ exemplaire d’une carte garnit le classeur 2', () => {
    assert.deepEqual([1, 2, 3, 4].map((n) => atLevel(3, n)), [3, 2, 1, 0]);
  });

  it('un niveau jamais rempli compte toutes ses cartes manquantes', () => {
    assert.deepEqual(levelStats(serie(), 2), { level: 2, owned: 0, missing: 100, completion: 0, valueEur: 0 });
  });

  it('propose autant de niveaux que déclarés ou détenus, vingt au plus', () => {
    assert.equal(levelsAvailable(serie()), 2);
    assert.equal(levelsAvailable(serie({ stats: { maxCopies: 5 } })), 5);
    assert.equal(levelsAvailable(serie({ stats: { maxCopies: 90 } })), 20);
  });

  it('le surnom de la série ne vaut que pour le premier classeur', () => {
    const s = serie({ alias: 'Ma série', runLabels: { 2: 'Échanges' } });
    assert.deepEqual([1, 2, 3].map((n) => nickname(s, n)), ['Ma série', 'Échanges', null]);
  });

  it('les compteurs du serveur l’emportent sur ceux de la série', () => {
    assert.equal(seriesMeasures(serie(), null, 1).completion, 4);
    assert.equal(seriesMeasures(serie(), { owned: 50, missing: 50 }, 1).completion, 50);
  });
});

describe('réglages d’une série', () => {
  it('n’envoient ni booster, ni accueil, ni nom quand rien n’a changé', () => {
    const s = serie({ custom: true });
    const patch = settingsPatch(s, settingsDraft(s));
    assert.deepEqual(['booster', 'accueil', 'name'].filter((k) => k in patch), []);
  });

  it('ne renomment jamais une série du catalogue', () => {
    const s = serie();
    const draft = { ...settingsDraft(s), name: 'Autre nom' };
    assert.equal('name' in settingsPatch(s, draft), false);
    assert.equal(previewOf(s, draft).name, 'Règne Delta');
  });

  it('ramènent le classeur d’accueil au dernier qui reste', () => {
    const s = serie({ accueil: 2 });
    assert.equal(settingsPatch(s, { ...settingsDraft(s), runs: 1 }).accueil, 1);
    assert.equal(settingsPatch(s, { ...settingsDraft(s), accueil: 0 }).accueil, null);
  });

  it('séparent la couleur du classeur 1 des autres couvertures', () => {
    const s = serie({ theme: 'or', covers: { 1: { title: 'Un' }, 2: { theme: 'cuir' } } });
    const patch = settingsPatch(s, settingsDraft(s));
    assert.equal(patch.theme, 'or');
    assert.deepEqual(patch.covers, { 1: { title: 'Un' }, 2: { theme: 'cuir' } });
  });
});

describe('valeur d’une carte', () => {
  it('majore le prix source de 60 %', () => {
    assert.equal(marketPrice(1), 1.6);
    assert.equal(marketPrice('0.05'), 0.08);
    assert.equal(marketPrice(''), null);
  });
});
