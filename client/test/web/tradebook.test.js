import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pocketPlace } from '../../src/features/tradebook/domain/pocketPlace.js';
import { readBook } from '../../src/features/tradebook/domain/readBook.js';
import { matchesWords, plainText, searchWords } from '../../src/features/tradebook/domain/tradeSearch.js';
import { TRADE_TABS, tradeListLines } from '../../src/features/tradebook/domain/tradeTabs.js';
import { bySeries, totals, tradeView } from '../../src/features/tradebook/domain/tradeView.js';

const COLUMNS = ['index', 'number', 'name', 'image', 'priceEur', 'pocket', 'quantity', 'held', 'wanted', 'printings', 'spare', 'spares'];
const SUMMARY = [
  { id: 'a', name: 'Règne Delta', code: 'DLR', language: 'fr', alias: null },
  { id: 'b', name: 'Autre', code: null, language: null, alias: 'Mes doubles' },
];
const BOOKS = [{ columns: COLUMNS, data: [
  { id: 'a', pockets: 9, volumePages: 4, volumes: 2, cards: [
    [1, '001/103', 'Scarhino', 'x.webp', 2, 1, 4, { Standard: 3, Reverse: 1 }, 0, 0, 2, { Standard: 2 }],
    [2, '002/103', 'Évoli', 'x.webp', 5, 38, 0, 0, 2, ['Reverse']],
  ] },
  { id: 'b', pockets: 4, volumePages: 6, volumes: 1, cards: [[12, '012/020', 'Girafarig', 'x.webp', 1, 12, 3, 0, 0, 0, 2]] },
] }];
const book = readBook(SUMMARY, BOOKS);
const [cherche, echange, tout] = TRADE_TABS;
const names = (cards) => cards.map((c) => c.name);

describe('le carnet d\'échange, sur le web', () => {
  it('relit les cartes envoyées en listes, et leur place dans le classeur', () => {
    assert.deepEqual([book[1].title, book[1].cards[0].qty, book[1].cards[0].spares], ['Mes doubles', 3, {}]);
    assert.equal(book[0].cards[0].place, 'tome 1, page 1, pochette 1');
    assert.equal(book[0].cards[1].place, 'tome 2, page 1, pochette 2');
    assert.equal(book[1].cards[0].place, 'page 3, pochette 4');
    assert.equal(pocketPlace(0, book[0]), '');
  });

  it('trie ce qu\'on cherche de ce qu\'on échange, et le compte', () => {
    assert.deepEqual(names(tradeView(book, cherche, {})), ['Évoli']);
    assert.deepEqual(names(tradeView(book, echange, { sort: 'nom' })), ['Girafarig', 'Scarhino']);
    assert.deepEqual(names(tradeView(book, tout, { sort: 'valeur' })), ['Évoli', 'Scarhino', 'Girafarig']);
    assert.deepEqual(totals(tradeView(book, echange, {}), echange), { copies: 4, value: 6 });
  });

  it('retrouve une carte par son numéro, son nom sans accent, ou les deux', () => {
    const find = (search) => names(tradeView(book, tout, { search }));
    assert.deepEqual([find('2'), find('evoli'), find('gira 12'), find('12/20'), find('delta')], [['Évoli'], ['Évoli'], ['Girafarig'], [], ['Scarhino', 'Évoli']]);
    assert.ok(matchesWords('012/020', plainText('Girafarig'), searchWords('12/020')));
  });

  it('écrit une liste à envoyer : les numéros, par série, avec les tirages', () => {
    const lines = tradeListLines(echange, bySeries(tradeView(book, echange, {})).map(({ series, cards }) => ({ title: series.name, cards })));
    assert.deepEqual(lines, [{ title: 'Règne Delta', numbers: '001 ×2' }, { title: 'Autre', numbers: '012 ×2' }]);
    assert.equal(tradeListLines(cherche, [{ title: 'x', cards: tradeView(book, cherche, {}) }])[0].numbers, '002 Reverse');
  });
});
