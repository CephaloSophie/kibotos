import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cedable, heldPrintings, possiblePrintings } from '../../src/features/movements/domain/printingOptions.js';

const versions = ['Standard', 'Reverse', 'Tampon'];

describe('tirages d’un échange', () => {
  it('ne propose de céder que les tirages détenus ; un exemplaire non précisé est ordinaire', () => {
    const card = { versions, quantity: 3, copies: [{}, { version: 'Reverse' }, { version: null }] };
    assert.deepEqual(heldPrintings(card), [{ name: 'Standard', held: 2 }, { name: 'Reverse', held: 1 }]);
    assert.deepEqual([cedable(card, ''), cedable(card, 'Reverse'), cedable(card, 'Tampon')], [3, 1, 0]);
  });

  it('propose tous les tirages d’une carte reçue, aucun si elle n’en a pas', () => {
    assert.deepEqual(possiblePrintings({ versions }).map((p) => p.name), versions);
    assert.deepEqual(possiblePrintings(null), []);
  });
});
