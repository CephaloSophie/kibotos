import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { GoalCard } from '../../src/app/modules/catalog/models/goal.model';
import { cardsAt, positionsOf } from '../../src/app/modules/catalog/services/card-positions';
import { draftCount, draftsOf, goalsOf, printedCards, suggestGoals } from '../../src/app/modules/catalog/services/goal-draft';

/** Six cartes : 1 à 4 au set, 5 et 6 secrètes ; 1 et 2 ont une reverse, 2 un tampon — la série de goals.test.js. */
const VERSIONS = [['Standard', 'Reverse'], ['Standard', 'Reverse', 'Tampon'], ['Standard'], ['Standard'], ['Standard'], ['Standard']];
const cards: GoalCard[] = VERSIONS.map((versions, i) => ({ index: i + 1, number: `00${i + 1}/004`, name: `Carte ${i + 1}`, rarity: i > 3 ? 'Secrète' : 'Commune', versions }));

describe('objectifs d\'une série, dans le back-office', () => {
  it('lit et écrit les positions comme le serveur', () => {
    assert.deepEqual(cardsAt(cards, '6, 1 – 3')?.map((c) => c.index), [1, 2, 3, 6]);
    assert.equal(cardsAt(cards, '*')?.length, 6);
    assert.equal(cardsAt(cards, '')?.length, 0);
    for (const wrong of ['abc', '5-2', '0', '1--3', '1-100000']) assert.equal(cardsAt(cards, wrong), undefined, wrong);
    assert.equal(positionsOf([cards[5]!, cards[0]!, cards[1]!], cards), '1-2, 6');
    assert.equal(positionsOf(cards, cards), '*');
  });

  it('propose les trois objectifs habituels, et compte leurs exemplaires', () => {
    const drafts = suggestGoals(cards, 4);
    assert.deepEqual(goalsOf(drafts), [
      { key: 'principal', cards: '1-4', versions: null, note: null },
      { key: 'master', cards: '*', versions: ['Standard', 'Reverse'], note: null },
      { key: 'ultra', cards: '*', versions: '*', note: null },
    ]);
    assert.deepEqual(drafts.map((d) => draftCount(d, cards)), [{ cards: 4, total: 4 }, { cards: 6, total: 8 }, { cards: 6, total: 9 }]);
  });

  it('ne propose pas un ultra qui ne demande rien de plus', () => {
    const plain = cards.map((c) => ({ ...c, versions: ['Standard'] }));
    assert.deepEqual(goalsOf(suggestGoals(plain, 4)).map((g) => g.key), ['principal', 'master']);
    const unnumbered = plain.map((c, i) => ({ ...c, number: `TG${i + 1}` }));
    assert.equal(printedCards(unnumbered, 4).length, 0);
    assert.equal(goalsOf(suggestGoals(unnumbered, 0))[0]?.cards, '*');
  });

  it('rend ce qu\'il a lu : ouvrir puis enregistrer ne change rien', () => {
    const goals = goalsOf(suggestGoals(cards, 4));
    assert.deepEqual(goalsOf(draftsOf(goals)), goals);
    assert.deepEqual(goalsOf(draftsOf([])), []);
  });
});
