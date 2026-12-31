import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { coverContent } from '../../src/features/binders/domain/coverContent.js';
import { coverOf } from '../../src/features/binders/domain/covers.js';
import { leafClass } from '../../src/features/binders/domain/leafClass.js';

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
  it('en double page, une seule planche tourne et l’autre se découvre', () => {
    assert.deepEqual([0, 1].map((i) => leafClass('next', i, true)), ['tpl-leaf-fall-left', 'tpl-leaf-reveal']);
    assert.deepEqual([0, 1].map((i) => leafClass('prev', i, true)), ['tpl-leaf-reveal', 'tpl-leaf-fall-right']);
    assert.equal(leafClass(null, 0, true), null);
  });
});
