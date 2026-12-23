import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  FAVORITES_MAX, favoritesOverflow, insertFavorite, isSectionOpen, migratePrefs, moveFavorite, removeFavorite, sanitizeFavorites, toggleFavorite,
} from '../../src/app/core/navigation/domain/nav-prefs';

describe('préférences et favoris', () => {
  it('un stockage abîmé revient aux valeurs par défaut', () => {
    assert.deepEqual(migratePrefs({ density: 'énorme', favBar: 'oui' }, []), migratePrefs(null, []));
    assert.equal(migratePrefs(null, ['catalogue']).sectionMode, 'all');
  });

  it('ne garde que des favoris connus, une fois chacun', () => {
    assert.deepEqual(sanitizeFavorites(['a', 'x', 'a', 7, 'b'], ['a', 'b']), ['a', 'b']);
    assert.deepEqual(sanitizeFavorites('abîmé', ['a']), []);
  });

  it('refuse un favori de trop, déplace, et rend sa place à un favori retiré', () => {
    const full = Array.from({ length: FAVORITES_MAX }, (_, i) => `f${i}`);
    assert.equal(toggleFavorite(full, 'neuf').length, FAVORITES_MAX);
    assert.deepEqual(moveFavorite(['a', 'b', 'c'], 'c', 0), ['c', 'a', 'b']);
    const { list, index } = removeFavorite(['a', 'b', 'c'], 'b');
    assert.deepEqual(insertFavorite(list, 'b', index), ['a', 'b', 'c']);
  });

  it('compte les puces qui tiennent, place du bouton « +N » comprise', () => {
    assert.deepEqual(favoritesOverflow([100, 100, 100], 308, 40, 4), { visible: 3 });
    assert.deepEqual(favoritesOverflow([100, 100, 100], 300, 40, 4), { visible: 2 });
  });

  it('ouvre d\'office la rubrique en cours, sauf si on vient de la replier', () => {
    const state = { mode: 'focus', opened: ['b'], folded: [], activeSectionId: 'a' } as const;
    assert.deepEqual(['a', 'b', 'c'].map((id) => isSectionOpen(id, state)), [true, true, false]);
    assert.equal(isSectionOpen('a', { ...state, activeClosed: true }), false);
  });
});
