import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { nextTreeFocus, typeahead } from '../../src/app/core/navigation/domain/tree-keys';
import { ancestorsOf, treeRows, type TreeState } from '../../src/app/core/navigation/domain/tree-rows';
import { CATALOG } from './fixtures';

const state = (over: Partial<TreeState> = {}): TreeState => ({
  only: null, sections: CATALOG.sections, favorites: [{ id: 'offers', label: 'Offres' }], favoritesOpen: false,
  isSectionOpen: (id) => id === 'catalogue', isItemOpen: () => false, ...over,
});
const ids = (s: TreeState, all?: boolean) => treeRows(s, all).map((r) => r.id);

describe('arbre du menu', () => {
  it('met à plat ce qui est visible, dans l\'ordre', () => {
    assert.deepEqual(ids(state()), ['fav', 'sec:catalogue', 'item:series', 'item:categories', 'sec:boutique']);
    assert.ok(ids(state({ favoritesOpen: true })).includes('fav:offers'));
    assert.ok(ids(state({ isItemOpen: () => true })).includes('sub:series.drafts'));
    assert.ok(!ids(state(), true).includes('sub:series.new'), 'une action n\'est pas une ligne');
  });

  it('ne montre qu\'une rubrique dans le volet du rail', () => {
    assert.deepEqual(ids(state({ only: CATALOG.sections[1]! })), ['item:offers']);
  });

  it('suit le clavier : déplier, entrer, remonter', () => {
    const rows = treeRows(state());
    assert.deepEqual(nextTreeFocus(rows, 'sec:boutique', 'ArrowRight'), { focusId: 'sec:boutique', toggle: 'sec:boutique' });
    assert.deepEqual(nextTreeFocus(rows, 'sec:catalogue', 'ArrowRight'), { focusId: 'item:series' });
    assert.deepEqual(nextTreeFocus(rows, 'item:categories', 'ArrowLeft'), { focusId: 'sec:catalogue' });
    assert.equal(nextTreeFocus(rows, 'fav', 'q'), null);
  });

  it('trouve à la frappe une ligne repliée, et sait quoi déplier', () => {
    const all = treeRows(state(), true);
    const hit = typeahead(all, 'fav', 'brou');
    assert.equal(hit, 'sub:series.drafts');
    assert.deepEqual(ancestorsOf(all, hit!), ['sec:catalogue', 'item:series']);
  });
});
