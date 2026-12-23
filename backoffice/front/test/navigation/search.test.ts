import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { flattenCatalog } from '../../src/app/core/navigation/domain/catalog';
import { complete } from '../../src/app/core/navigation/domain/search/complete';
import { highlight, splitHighlight } from '../../src/app/core/navigation/domain/search/highlight';
import { search } from '../../src/app/core/navigation/domain/search/search';
import { buildIndex } from '../../src/app/core/navigation/domain/search/search-index';
import { editDistance } from '../../src/app/core/navigation/domain/search/search-text';
import { CATALOG } from './fixtures';

const index = buildIndex(flattenCatalog(CATALOG), CATALOG.sections);
const first = (text: string) => search(text, index)[0]?.entry.id;

describe('recherche du back-office', () => {
  it('trouve sans accents, sans casse et par mot-clé', () => {
    assert.equal(first('SERIES'), 'series');
    assert.equal(first('booster'), 'series');
    assert.equal(first('categorie'), 'categories');
  });

  it('pardonne une faute de frappe, pas un autre mot', () => {
    assert.equal(first('brouilons'), 'series.drafts');
    assert.equal(first('xylophone'), undefined);
    assert.equal(editDistance('offre', 'ofrfe'), 1);
  });

  it('se limite à la rubrique visée par @', () => {
    const hits = search('@bout prix', index);
    assert.deepEqual(hits.map((h) => h.entry.sectionId), ['boutique']);
    assert.deepEqual(search('@boutique', index).map((h) => h.entry.id), ['offers']);
  });

  it('surligne ce qui est tapé dans le libellé d\'origine', () => {
    const label = 'Séries et cartes';
    assert.deepEqual(splitHighlight(label, highlight(label, ['cart'])), [
      { text: 'Séries et ', on: false }, { text: 'cart', on: true }, { text: 'es', on: false },
    ]);
  });

  it('propose la fin du mot, et la rubrique après @', () => {
    assert.equal(complete('brouil', index).ghost, 'lons');
    assert.equal(complete('@bou', index).suggestions[0]?.accept, '@boutique ');
    assert.deepEqual(complete('b', index).suggestions, []);
  });
});
