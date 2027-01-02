import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { binderWall } from '../../src/features/binders/domain/binderWall.js';
import { coverContent } from '../../src/features/binders/domain/coverContent.js';
import { coverOf } from '../../src/features/binders/domain/covers.js';
import { leafTurn } from '../../src/features/binders/domain/leafTurn.js';
import { binderAtLevel, binderPatch, capacityText, pageLabel } from '../../src/features/binders/domain/physicalBinder.js';

const serie = { _id: 's1', name: 'Règne Delta', setNumber: '103' };

describe('couverture d’un classeur', () => {
  it('prend le nom du niveau, sinon celui de la série', () => {
    assert.equal(coverOf({ ...serie, runLabels: { 2: 'Doubles' } }, 2).title, 'Doubles');
    assert.equal(coverOf(serie, 2).title, 'Règne Delta');
  });

  it('n’écrit pas deux fois le nom officiel', () => {
    assert.equal(coverContent(serie, coverOf(serie), null).officialName, null);
    const titree = { ...serie, covers: { 1: { title: 'Le mien' } } };
    assert.equal(coverContent(titree, coverOf(titree), null).officialName, 'Règne Delta');
  });

  it('dit « ×3 » pour la série entière, « 2/3 » pour l’un de ses classeurs', () => {
    const badge = (stats) => coverContent(serie, coverOf(serie), { owned: 1, total: 2, ...stats }).badge?.text;
    assert.equal(badge({ runs: 3 }), '×3');
    assert.equal(badge({ runs: 3, level: 2 }), '2/3');
    assert.equal(badge({ runs: 1, level: 1 }), undefined);
  });

  it('n’annonce « Complète » que lorsqu’il ne manque rien', () => {
    const percent = (owned) => coverContent(serie, coverOf(serie), { owned, total: 1000 }).percent;
    assert.equal(percent(999), '99 %');
    assert.equal(percent(1000), 'Complète');
  });
});

describe('feuille qui tourne', () => {
  const moving = (direction, index, double) => Object.values(leafTurn(direction, index, double)).filter((name) => /lift|land/.test(name));

  it('en double page, une seule feuille tourne : elle se lève d’un côté et retombe de l’autre', () => {
    assert.deepEqual([0, 1].map((i) => moving('next', i, true)), [['tpl-leaf-land-left'], ['tpl-leaf-lift-right']]);
    assert.deepEqual([0, 1].map((i) => moving('prev', i, true)), [['tpl-leaf-lift-left'], ['tpl-leaf-land-right']]);
    assert.equal(leafTurn(null, 0, true), null);
  });

  it('une page à la fois, la reliure reste à gauche', () => {
    assert.deepEqual(moving('next', 0, false), ['tpl-leaf-lift-right']);
    assert.deepEqual(moving('prev', 0, false), ['tpl-leaf-land-right']);
  });
});

describe('le classeur comme le vrai', () => {
  const serie3 = { ...serie, binder: { rows: 4, cols: 3, place: 'Salon', printings: 'beside' }, binders: { 3: { rows: 2, cols: 2 } } };

  it('fait les classeurs suivants semblables au premier, sauf celui qu’on a réglé', () => {
    assert.deepEqual(binderAtLevel(serie), { rows: 3, cols: 3, transparent: false });
    // Il n'est pas rangé au même endroit, et n'a pas de pochette par tirage.
    assert.deepEqual(binderAtLevel(serie3, 2), { rows: 4, cols: 3, transparent: false });
    assert.equal(binderAtLevel(serie3, 3).rows, 2);
    assert.deepEqual(binderPatch(1, { rows: 4 }), { binder: { rows: 4 } });
    assert.deepEqual(binderPatch(2, { rows: 4 }), { binders: { 2: { rows: 4 } } });
  });

  it('dit la page comme on la lit sur le vrai, tome compris', () => {
    assert.equal(pageLabel([1]), 'Page 1');
    assert.equal(pageLabel([2, 3]), 'Pages 2 – 3');
    assert.equal(pageLabel([42, 43], 2, 40), 'Tome 2 · pages 2 – 3');
    assert.equal(pageLabel([], 1, 40), 'Page 1');
  });

  it('compte ses pochettes', () => {
    assert.match(capacityText({ sheets: 20, rows: 3, cols: 3 }), /20 feuilles · 40 pages · 360 pochettes/);
    assert.match(capacityText({ sheets: 20, rows: 3, cols: 3, sides: 1 }), /180 pochettes/);
  });
});

describe('le mur de classeurs', () => {
  const entry = (title, place, owned = 0, value = 0) => ({ title, place, owned, total: 4, value });
  const all = [entry('Zed', 'Boîte 10', 4, 1), entry('Éclat', 'Boîte 2', 3, 9), entry('151', '', 1), entry('Arène 10', 'Boîte 2'), entry('Arène 9', 'Boîte 2')];
  const shape = (order) => binderWall(all, order).map((g) => `${g.label}: ${g.entries.map((e) => e.title).join(', ')}`);

  it('range par emplacement, les sans-place en dernier', () => {
    assert.deepEqual(shape('place'), ['Boîte 2: Arène 9, Arène 10, Éclat', 'Boîte 10: Zed', 'Sans emplacement: 151']);
  });
  it('range par lettre, par avancement, par valeur', () => {
    assert.deepEqual(shape('name'), ['0-9: 151', 'A: Arène 9, Arène 10', 'E: Éclat', 'Z: Zed']);
    assert.deepEqual(shape('progress'), ['Complets: Zed', '75 % et plus: Éclat', 'De 25 à 50 %: 151', 'À commencer: Arène 9, Arène 10']);
    assert.deepEqual(shape('value')[0].slice(0, 13), ': Éclat, Zed,');
  });
});
