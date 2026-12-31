import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addToDraft, draftLoad, setDraftPrinting, setDraftQuantity } from '../../src/features/batches/domain/draft.js';

const card = (id, seriesId = 's1') => ({ _id: id, seriesId });
const booster = (size, countRepeats = false) => ({ size, countRepeats });
const saisir = (cards, regle) => cards.reduce((lines, c) => addToDraft(lines, c, regle) ?? lines, []);

describe('lot d’ajout', () => {
  it('met la dernière carte saisie en tête, nouvelle ou incrémentée', () => {
    const lines = saisir([card('a'), card('b'), card('a')], booster(10));
    assert.deepEqual(lines.map((l) => [l.key, l.quantity]), [['a', 2], ['b', 1]]);
  });

  it('s’arrête au booster de la série, sans compter les répétitions', () => {
    const plein = saisir([card('a'), card('b')], booster(2));
    assert.equal(addToDraft(plein, card('c'), booster(2)), null);
    assert.equal(addToDraft(plein, card('a'), booster(2)).length, 2);
    assert.equal(addToDraft(plein, card('x', 's2'), booster(2)).length, 3, 'chaque série a son booster');
  });

  it('compte chaque exemplaire quand la série le demande', () => {
    const lines = saisir([card('a'), card('a')], booster(2, true));
    assert.equal(draftLoad(lines, 's1', true), 2);
    assert.equal(addToDraft(lines, card('a'), booster(2, true)), null);
    assert.equal(setDraftQuantity(lines, 'a', 3, booster(2, true)), null);
  });

  it('sépare les tirages d’une carte, qui reste une seule carte pour le booster', () => {
    const pikachu = { ...card('a'), versions: ['Standard', 'Reverse'] };
    const regle = booster(1);
    let lines = setDraftPrinting(saisir([pikachu], regle), 'a', 'Reverse');
    assert.deepEqual(lines.map((l) => [l.version, l.quantity]), [['Reverse', 1]]);
    lines = addToDraft(lines, pikachu, regle);
    assert.deepEqual(lines.map((l) => [l.version, l.quantity]), [[null, 1], ['Reverse', 1]], 'une saisie ne dit rien du tirage');
    assert.equal(draftLoad(lines, 's1', false), 1);
    lines = setDraftPrinting(lines, 'a|Reverse', 'Standard');
    assert.deepEqual(lines.map((l) => [l.key, l.version, l.quantity]), [['a', null, 2]], 'les deux lignes se rejoignent');
  });

  it('retire une ligne à zéro et plafonne une quantité', () => {
    const lines = saisir([card('a')], booster(10));
    assert.deepEqual(setDraftQuantity(lines, 'a', 0, booster(10)), []);
    assert.equal(setDraftQuantity(lines, 'a', 5000, booster(10))[0].quantity, 99);
  });
});
