import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addToDraft, draftLoad, setDraftQuantity } from '../../src/features/batches/domain/draft.js';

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

  it('retire une ligne à zéro et plafonne une quantité', () => {
    const lines = saisir([card('a')], booster(10));
    assert.deepEqual(setDraftQuantity(lines, 'a', 0, booster(10)), []);
    assert.equal(setDraftQuantity(lines, 'a', 5000, booster(10))[0].quantity, 99);
  });
});
