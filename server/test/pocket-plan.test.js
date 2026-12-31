import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { binderNav, sheetFor } from '../src/modules/binders/domain/binderLayout.js';
import { binderAtLevel, mergeBinder, normalizeBinder } from '../src/modules/binders/domain/physicalBinder.js';
import {
  arrangedFor, arrangePockets, leadingBlanks, planPockets, pocketEntries, volumeOf,
} from '../src/modules/binders/domain/pocketPlan.js';

/*
 * Le classeur affiché doit pouvoir être celui qui est posé sur l'étagère :
 * chaque test décrit une façon réelle de ranger ses cartes.
 */

const cards = (n, versions = []) => Array.from({ length: n }, (_, i) => ({ index: i + 1, versions }));
const plain = (n) => pocketEntries(cards(n));
const nine = { rows: 3, cols: 3 };

/** Page par page, l'index de la carte de chaque pochette ; un point quand elle est vide. */
const shown = (entries, binder) => {
  const { pockets } = planPockets(entries, binder);
  const size = binder.rows * binder.cols;
  return Array.from({ length: pockets.length / size }, (_, p) => pockets.slice(p * size, (p + 1) * size)
    .map((i) => (i < 0 ? '.' : entries[i].key)).join(' '));
};

describe('rangement du classeur', () => {
  it('suit les numéros quand rien n\'est réglé', () => {
    assert.deepEqual(shown(plain(5), { rows: 2, cols: 2 }), ['1 2 3 4', '5 . . .']);
    assert.deepEqual(planPockets([], nine).pages, 1, 'une série sans carte a quand même une page');
  });

  it('se remplit par colonnes quand on range ainsi', () => {
    assert.deepEqual(shown(plain(7), { rows: 3, cols: 2, order: 'columns' }), ['1 4 2 5 3 6', '7 . . . . .']);
  });

  it('laisse une page de garde, et des pochettes vides où l\'on veut', () => {
    assert.deepEqual(shown(plain(3), { rows: 2, cols: 2, blanks: [0, 1, 2, 3] }), ['. . . .', '1 2 3 .']);
    assert.deepEqual(shown(plain(4), { rows: 2, cols: 2, blanks: [2] }), ['1 2 . 3', '4 . . .']);
  });

  it('commence une page neuve pour les secrètes, sans page blanche quand la précédente est pleine', () => {
    assert.deepEqual(shown(plain(5), { rows: 2, cols: 2, breaks: ['4'] }), ['1 2 3 .', '4 5 . .']);
    assert.deepEqual(shown(plain(5), { rows: 2, cols: 2, breaks: ['5'] }), ['1 2 3 4', '5 . . .']);
  });

  it('ne garnit que les pages de droite quand on range sur une seule face', () => {
    assert.deepEqual(shown(plain(5), { rows: 2, cols: 2, sides: 1 }), ['1 2 3 4', '. . . .', '5 . . .', '. . . .']);
  });

  it('donne sa pochette à chaque tirage : à côté de la carte, ou après toutes les autres', () => {
    const list = [{ index: 1, versions: ['Standard', 'Reverse'] }, { index: 2, versions: ['Standard'] }, { index: 3, versions: ['Standard', 'Reverse'] }];
    const asked = (card) => card.versions;
    const four = { rows: 2, cols: 2 };
    assert.deepEqual(shown(pocketEntries(list, 'beside', asked), four), ['1 1:Reverse 2 3', '3:Reverse . . .']);
    assert.deepEqual(shown(pocketEntries(list, 'end', asked), four), ['1 2 3 1:Reverse', '3:Reverse . . .']);
    assert.deepEqual(shown(pocketEntries(list, undefined, asked), four), ['1 2 3 .']);
  });

  it('montre les feuilles vides du classeur, et ouvre un second tome quand il déborde', () => {
    const roomy = planPockets(plain(9), { ...nine, sheets: 3 });
    assert.deepEqual([roomy.pages, roomy.volumes, roomy.volumePages], [6, 1, 6]);
    const full = planPockets(plain(40), { ...nine, sheets: 2 });
    assert.deepEqual([full.pages, full.volumes, full.volumePages], [8, 2, 4]);
    assert.deepEqual(volumeOf(5, 4), { volume: 2, page: 1, first: 5, last: 8 });
  });

  it('ouvre et ferme chaque tome sur son carton', () => {
    assert.deepEqual(sheetFor(5, 8, 2, 4), { anchor: 5, slots: [{ cover: 'left' }, { page: 5 }] });
    assert.deepEqual(sheetFor(4, 8, 2, 4).slots, [{ page: 4 }, { cover: 'right' }]);
    const at = (page) => { const { anchor } = sheetFor(page, 8, 2, 4); return binderNav(2, page, anchor, 8, 4); };
    assert.deepEqual([1, 2, 4, 5, 6, 8].map((p) => at(p).next), [2, 4, 5, 6, 8, null]);
    assert.deepEqual([1, 2, 4, 5, 6, 8].map((p) => at(p).prev), [null, 1, 2, 4, 5, 6]);
    assert.deepEqual([1, 2, 4, 5, 6, 8].map((p) => at(p).sheetIndex), [1, 2, 3, 4, 5, 6]);
  });
});

describe('ranger à la main', () => {
  const entries = plain(8);
  const four = { rows: 2, cols: 2 };
  const after = (binder, action, move) => arrangePockets(entries, binder, action, move);

  it('échange deux cartes sans que les autres bougent, même au bord d\'une page neuve', () => {
    assert.deepEqual(shown(entries, after(four, 'move', { from: 0, to: 6 })), ['7 2 3 4', '5 6 1 8']);
    const sectioned = { ...four, breaks: ['5'], blanks: [3] };
    assert.deepEqual(shown(entries, sectioned), ['1 2 3 .', '4 . . .', '5 6 7 8']);
    assert.deepEqual(shown(entries, after(sectioned, 'move', { from: 8, to: 9 })), ['1 2 3 .', '4 . . .', '6 5 7 8']);
  });

  it('pose une carte dans une pochette vide : elle laisse un trou, rien d\'autre ne bouge', () => {
    const roomy = { ...four, sheets: 2 };
    const moved = after(roomy, 'move', { from: 2, to: 9 });
    assert.deepEqual(shown(entries, moved), ['1 2 . 4', '5 6 7 8', '. 3 . .', '. . . .']);
    assert.deepEqual(shown(entries, after(moved, 'move', { from: 9, to: 2 })), shown(entries, roomy));
  });

  it('oublie un échange défait : le classeur redevient ordinaire', () => {
    const swapped = after(four, 'move', { from: 1, to: 5 });
    assert.deepEqual(Object.keys(swapped.placed).length, 2);
    assert.deepEqual(after(swapped, 'move', { from: 1, to: 5 }).placed, {});
  });

  it('décale les suivantes quand on laisse une pochette vide, et les ramène ensuite', () => {
    const hole = after(four, 'blank', { pocket: 1, on: true });
    assert.deepEqual(shown(entries, hole), ['1 . 2 3', '4 5 6 7', '8 . . .']);
    assert.deepEqual(shown(entries, after(hole, 'blank', { pocket: 1, on: false })), ['1 2 3 4', '5 6 7 8']);
  });

  it('ouvre une page neuve à une carte, et la referme', () => {
    const broken = after(four, 'page', { pocket: 2, on: true });
    assert.deepEqual(shown(entries, broken), ['1 2 . .', '3 4 5 6', '7 8 . .']);
    assert.deepEqual(shown(entries, after(broken, 'page', { pocket: 4, on: false })), ['1 2 3 4', '5 6 7 8']);
  });

  it('règle les pochettes vides du début sans toucher aux autres', () => {
    const lead = after({ ...four, blanks: [6] }, 'lead', { count: 4 });
    assert.equal(leadingBlanks(lead), 4);
    assert.deepEqual(lead.blanks, [0, 1, 2, 3, 6]);
    assert.deepEqual(after(lead, 'lead', { count: 0 }).blanks, [6]);
    assert.deepEqual(after({ ...four, placed: { 3: 0, 4: 9 } }, 'lead', { count: 4 }).placed, { 4: 9 }, 'la page de garde est vraiment vide');
  });

  it('remet tout dans l\'ordre des numéros', () => {
    const messy = after(after(four, 'move', { from: 0, to: 6 }), 'blank', { pocket: 1, on: true });
    assert.deepEqual(shown(entries, after(messy, 'reset', {})), ['1 2 3 4', '5 6 7 8']);
  });

  it('garde un rangement par objectif : regarder un set principal ne dérange pas le master set', () => {
    const binder = { ...four, arrangements: { master: { blanks: [0] } } };
    assert.deepEqual(arrangedFor(binder, 'master').blanks, [0]);
    assert.equal(arrangedFor(binder, null).blanks, undefined);
  });
});

describe('réglages d\'un classeur', () => {
  const ordinary = { rows: 3, cols: 3, spread: 1, transparent: false };

  it('ne disent rien de ce qui est ordinaire', () => {
    assert.deepEqual(normalizeBinder(null), ordinary);
    assert.deepEqual(normalizeBinder({ sheets: 0, order: 'rows', sides: 2, printings: 'autre', pageColor: 'red', binding: 'colle', place: ' ' }), ordinary);
  });

  it('gardent le vrai classeur : feuilles, pages, anneaux, endroit', () => {
    const real = { rows: 4, cols: 5, spread: 2, transparent: true, sheets: 20, pageColor: '#101010', binding: 'rings', place: 'Salon, étagère 2', order: 'columns', sides: 1, printings: 'end' };
    assert.deepEqual(normalizeBinder(real), real);
  });

  it('écartent un rangement mal formé, deux cartes dans une pochette comprises', () => {
    const { arrangements } = normalizeBinder({
      arrangements: { all: { blanks: [3, 1, 1, -2, 'x'], breaks: ['12', 'zz', '7:Reverse'], placed: { 5: 8, 6: 8, bad: 2, 9: -1 } }, 'pas bon!': { blanks: [1] }, master: {} },
    });
    assert.deepEqual(arrangements, { all: { blanks: [1, 3], breaks: ['12', '7:Reverse'], placed: { 5: 8 } } });
  });

  it('gardent ce que la demande tait : une ancienne application n\'efface pas un rangement', () => {
    const saved = { ...ordinary, sheets: 20, arrangements: { all: { blanks: [0] } } };
    assert.deepEqual(mergeBinder(saved, { rows: 4, cols: 3, spread: 1, transparent: true }), { ...saved, rows: 4, transparent: true });
    assert.deepEqual(mergeBinder(saved, { sheets: null, arrangements: null }), ordinary);
  });

  it('un second classeur ressemble au premier, sauf sa place et ses tirages', () => {
    const state = { binder: { ...ordinary, rows: 4, printings: 'beside', place: 'Bureau' }, binders: { 3: { ...ordinary, cols: 4, place: 'Cave' } } };
    assert.equal(binderAtLevel(state, 1).printings, 'beside');
    assert.deepEqual(binderAtLevel(state, 2), { ...ordinary, rows: 4 });
    assert.deepEqual(binderAtLevel(state, 3), { ...ordinary, cols: 4, place: 'Cave' });
  });
});
