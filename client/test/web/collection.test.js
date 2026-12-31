import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bulkCopies, bulkLines } from '../../src/features/collection/domain/bulkText.js';
import { LINE_FILTERS, sessionStats } from '../../src/features/inventory/domain/sessionLines.js';

describe('saisie en masse', () => {
  it('lit une référence par ligne ou par virgule', () => {
    assert.deepEqual(bulkLines(' 51 \n\n52, 53;54'), ['51', '52', '53', '54']);
  });

  it('compte les exemplaires annoncés', () => {
    assert.equal(bulkCopies(['51', '52 x5', '53 ×2', '54 3']), 11);
    assert.equal(bulkCopies(['51 x0']), 1);
  });
});

describe('pointage d’un inventaire', () => {
  const lines = [
    { expected: 2, counted: 2 }, { expected: 3, counted: 1 }, { expected: 0, counted: 1 }, { expected: 4, counted: null },
  ];

  it('sépare manques et surplus, sans les compenser', () => {
    assert.deepEqual(sessionStats(lines), { total: 4, pointees: 3, ecarts: 2, manques: 2, surplus: 1, attendu: 9, compte: 4 });
  });

  it('une carte comptée à zéro est pointée, une carte non comptée ne l’est pas', () => {
    assert.equal(LINE_FILTERS.restantes([{ expected: 1, counted: 0 }]).length, 0);
    assert.equal(LINE_FILTERS.restantes(lines).length, 1);
    assert.equal(LINE_FILTERS.ecarts(lines).length, 2);
  });
});
