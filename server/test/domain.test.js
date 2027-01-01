import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { binderNav, sheetFor } from '../src/modules/binders/domain/binderLayout.js';
import { BinderPages, countByStatus, findTarget } from '../src/modules/binders/domain/binderPages.js';
import { pocketEntries, planPockets } from '../src/modules/binders/domain/pocketPlan.js';
import { seeThroughPosition } from '../src/modules/binders/domain/seeThrough.js';
import { marketPrice } from '../src/modules/cards/domain/pricing.js';
import { validateCollectionPayload, collectionTemplate } from '../src/modules/collection/domain/collectionFormat.js';
import { binderOf } from '../src/modules/inventory/domain/binderShare.js';
import { MAX_LEVELS, buildLevels } from '../src/modules/series/domain/levels.js';

/*
 * Les règles du domaine, sans base ni serveur : les exemples sont ceux que
 * l'architecte a donnés (CLAUDE.md, sections 5, 6, 9, 10, 11 et 13).
 */

/** Une série de `n` cartes, numérotées de 1 à n. */
const cards = (n) => Array.from({ length: n }, (_, i) => ({ _id: `c${i + 1}`, index: i + 1, number: `${i + 1}/${n}` }));
const histogramOf = (quantities) => [...Map.groupBy(quantities, (q) => q)].map(([q, group]) => ({ q, cards: group.length, value: 0 }));
const sum = (values) => values.reduce((total, value) => total + value, 0);

describe('niveaux d\'une série', () => {
  it('donne au niveau N les cartes détenues au moins N fois', () => {
    const levels = buildLevels(histogramOf([5, 8, 3, 9, 1]), 10);
    assert.deepEqual(levels.map((level) => level.owned), [5, 4, 4, 3, 3, 2, 2, 2, 1]);
    assert.equal(levels[0].missing, 5);
    assert.equal(levels[0].completion, 50);
  });

  it('additionne ses niveaux au nombre d\'exemplaires', () => {
    for (const quantities of [[1], [2, 2, 2], [5, 8, 3, 9], [1, 1, 20]]) {
      assert.equal(sum(buildLevels(histogramOf(quantities), 30).map((level) => level.owned)), sum(quantities));
    }
  });

  it('s\'arrête à vingt niveaux, et en montre toujours un', () => {
    assert.equal(buildLevels(histogramOf([500]), 1).length, MAX_LEVELS);
    assert.deepEqual(buildLevels([], 4).map(({ level, owned, missing }) => ({ level, owned, missing })), [{ level: 1, owned: 0, missing: 4 }]);
  });
});

describe('valeur d\'une carte', () => {
  it('retient le prix source majoré de 60 %', () => {
    assert.equal(marketPrice(10), 16);
    assert.equal(marketPrice('0.05'), 0.08);
    assert.equal(marketPrice(0), 0);
  });

  it('ne donne pas de valeur à une carte sans prix', () => {
    for (const missing of [null, undefined, '', 'cher']) assert.equal(marketPrice(missing), null);
  });
});

describe('pochettes transparentes, en 3 × 3', () => {
  const format = { rows: 3, cols: 3 };
  /** Ce que laisse voir la pochette d'une carte absente, quand seules `owned` sont là. */
  const seen = (cardNumber, owned, total = 45) => {
    const position = cardNumber - 1;
    const through = seeThroughPosition(
      Math.floor(position / 9) + 1, position % 9, format, (pos) => pos < total && owned.includes(pos + 1), 1, Math.ceil(total / 9),
    );
    return through && { card: through.pos + 1, page: through.page, depth: through.depth };
  };
  const all = (...absent) => Array.from({ length: 45 }, (_, i) => i + 1).filter((n) => !absent.includes(n));

  it('montre le dos de la carte 12 au travers de la carte 1 : l\'autre face de la même feuille', () => {
    assert.deepEqual(seen(1, all(1)), { card: 12, page: 2, depth: 1 });
  });

  it('montre le recto de la carte 19 si la 12 manque aussi : la feuille suivante', () => {
    assert.deepEqual(seen(1, all(1, 12)), { card: 19, page: 3, depth: 2 });
  });

  it('regarde vers les pages précédentes depuis une page paire', () => {
    assert.deepEqual(seen(29, all(29)), { card: 20, page: 3, depth: 1 });
    assert.deepEqual(seen(30, all(30, 19)), { card: 12, page: 2, depth: 2 });
  });

  it('reste noire quand on sort du classeur sans rien trouver', () => {
    assert.equal(seen(1, []), null);
    assert.equal(seen(10, all(10, 3)), null, 'page 2 : derrière elle, il n\'y a que la page 1');
  });
});

describe('classeur', () => {
  it('ouvre la page 1 seule à droite, puis les pages deux par deux, et ferme par le dos', () => {
    assert.deepEqual(sheetFor(1, 6, 2).slots, [{ cover: 'left' }, { page: 1 }]);
    assert.deepEqual(sheetFor(3, 6, 2), { anchor: 2, slots: [{ page: 2 }, { page: 3 }] });
    assert.deepEqual(sheetFor(6, 6, 2).slots, [{ page: 6 }, { cover: 'right' }]);
    assert.deepEqual(sheetFor(4, 6, 1).slots, [{ page: 4 }]);
  });

  it('mène d\'une feuille à l\'autre', () => {
    assert.deepEqual(binderNav(2, 1, 1, 6), { sheets: 4, sheetIndex: 1, prev: null, next: 2 });
    assert.deepEqual(binderNav(2, 2, 2, 6), { sheets: 4, sheetIndex: 2, prev: 1, next: 4 });
    assert.deepEqual(binderNav(2, 6, 6, 6), { sheets: 4, sheetIndex: 4, prev: 4, next: null });
    assert.deepEqual(binderNav(1, 3, 3, 6), { sheets: 6, sheetIndex: 3, prev: 2, next: 4 });
  });

  const owned = new Set([1, 2, 3, 4, 10]);
  const entries = pocketEntries(cards(10));
  const pages = new BinderPages({
    cards: cards(10), entries, plan: planPockets(entries, { rows: 2, cols: 2 }), pageSize: 4, ownedAt: (entry) => owned.has(entry.index),
  });

  it('dit l\'état de chaque page, dernière page incomplète comprise', () => {
    assert.deepEqual(pages.map(), [
      { page: 1, owned: 4, slots: 4, status: 'complete' },
      { page: 2, owned: 0, slots: 4, status: 'empty' },
      { page: 3, owned: 1, slots: 2, status: 'partial' },
    ]);
    assert.deepEqual(countByStatus(pages.map()), { complete: 1, partial: 1, empty: 1 });
  });

  it('saute à la prochaine carte manquante ou possédée, dans les deux sens', () => {
    assert.equal(pages.locate(pages.seek({ owned: false, from: 1, forward: true })).page, 2);
    assert.equal(pages.locate(pages.seek({ owned: true, from: 1, forward: true })).index, 10);
    assert.equal(pages.locate(pages.seek({ owned: true, from: 3, forward: false })).index, 4);
    assert.equal(pages.seek({ owned: true, from: 3, forward: true }), -1);
  });

  it('retrouve une carte par son numéro, sinon par son nom', () => {
    assert.deepEqual(findTarget('51/103'), { index: 51 });
    assert.deepEqual(findTarget('51'), { index: 51 });
    assert.deepEqual(findTarget('Pikachu'), { name: 'Pikachu' });
  });
});

describe('part du classeur et supplémentaires', () => {
  const series = (runs, quantities) => ({
    runs, totalCards: 10, stats: { levels: buildLevels(histogramOf(quantities), 10), ownedQty: sum(quantities) },
  });

  it('range min(quantité, fois) en classeur, le reste en supplément', () => {
    const quantities = [5, 8, 3, 9, 1];
    for (const runs of [1, 2, 4, 20]) {
      const { copies, extras } = binderOf(series(runs, quantities));
      assert.equal(copies, sum(quantities.map((q) => Math.min(q, runs))));
      assert.equal(extras, sum(quantities.map((q) => Math.max(0, q - runs))));
    }
  });
});

describe('format d\'import de la collection', () => {
  const file = (over) => ({ format: 'pokedex-collection/1', cards: [{ ref: '001/103', quantity: 2 }], ...over });
  const refused = (payload, pattern) => assert.throws(() => validateCollectionPayload(payload), pattern);

  it('accepte son propre modèle', () => {
    assert.equal(validateCollectionPayload(collectionTemplate()).entries.length, 3);
  });

  it('refuse un fichier qui ne se déclare pas, et l\'export d\'une série', () => {
    refused(file({ format: undefined }), /Format manquant ou inconnu/);
    refused(file({ format: 'pokedex-series/1' }), /Une série/);
    refused(file({ format: 'pokedex-collection/2' }), /Version de format non gérée/);
    refused([], /objet JSON/);
  });

  it('refuse le fichier entier dès qu\'une carte est fausse, et les nomme toutes', () => {
    const cardsWith = [{ ref: '001/103', quantity: 1 }, { ref: '002/103', quantity: 0 }, { quantity: 1 }, { ref: '003/103', quantity: 1.5 }];
    refused(file({ cards: cardsWith }), (error) => {
      assert.match(error.message, /cards\[1\][\s\S]*cards\[2\][\s\S]*cards\[3\]/);
      return true;
    });
  });

  it('additionne une carte citée deux fois, et le signale', () => {
    const { entries, warnings } = validateCollectionPayload(file({ cards: [{ ref: '001/103', quantity: 2 }, { ref: '001/103', quantity: 3 }] }));
    assert.deepEqual(entries.map((entry) => entry.quantity), [5]);
    assert.equal(warnings.length, 1);
  });
});
