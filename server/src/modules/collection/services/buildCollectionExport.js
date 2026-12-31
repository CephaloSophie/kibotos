import { col } from '../../../core/database/collections.js';
import { exportedSettings } from '../../binders/domain/binderSettings.js';
import { categoriesById } from '../../categories/services/categoriesCache.js';
import { COLLECTION_FORMAT } from '../domain/collectionFormat.js';
import { exportedPrintings } from '../domain/printings.js';

/**
 * Instantané portable de la collection : ce que vous possédez, vos listes de
 * favoris, vos étiquettes, les séries suivies et vos classeurs — leur format,
 * leur couverture, les cartes rangées à la main. Les cartes sont désignées par
 * leur référence lisible (« 001/103 »), jamais par un identifiant de base, pour
 * qu'un export reste valable après un réimport des séries.
 */
export async function exportCollection(user) {
  const userId = user._id;
  const [states, favorites, items, categories] = await Promise.all([
    col.userSeries().find({ userId }, { projection: { stats: 0 } }).toArray(),
    col.favorites().find({ userId }).sort({ createdAt: 1 }).toArray(),
    col.items().find({ userId }).sort({ setNumber: 1, 'card.index': 1 }).toArray(),
    categoriesById(),
  ]);

  const favName = new Map(favorites.map((f) => [String(f._id), f.name]));
  const slugOf = (id) => (id ? categories.get(String(id))?.slug ?? null : null);

  return {
    format: COLLECTION_FORMAT,
    exportedAt: new Date().toISOString(),
    owner: { username: user.username, displayName: user.displayName ?? user.username },
    counts: {
      cards: items.length,
      copies: items.reduce((s, i) => s + (i.quantity ?? 0), 0),
    },
    series: states.map((s) => ({
      setNumber: s.setNumber,
      name: s.name,
      language: s.language ?? 'FR',
      category: slugOf(s.categoryId),
      tracked: !!s.tracked,
      settings: exportedSettings(s),
    })),
    favorites: favorites.map((f) => ({
      name: f.name, emoji: f.emoji ?? null, color: f.color ?? null,
    })),
    cards: items.map((i) => ({
      ref: `${i.card?.number ?? ''}`.includes('/')
        ? i.card.number
        : `${i.card?.number ?? ''}/${i.setNumber}`,
      setNumber: i.setNumber,
      // Deux jeux peuvent avoir chacun leur série « 103 » : la catégorie lève
      // l'ambiguïté au réimport.
      category: slugOf(i.categoryId ?? i.card?.categoryId),
      name: i.card?.name ?? null,
      quantity: i.quantity ?? 0,
      acquiredAt: (i.copies ?? []).map((c) => new Date(c.acquiredAt).toISOString()),
      notes: (i.copies ?? []).map((c) => c.note ?? null),
      ...exportedPrintings(i.copies),
      tags: i.tags ?? [],
      favorites: (i.favoriteIds ?? []).map((id) => favName.get(String(id))).filter(Boolean),
      note: i.note ?? null,
    })),
  };
}
