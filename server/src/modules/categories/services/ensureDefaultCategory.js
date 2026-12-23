import { col } from '../../../core/database/collections.js';
import { actorOf } from '../../audit/services/audit.js';

/**
 * Passage du prototype mono-utilisateur à plusieurs comptes.
 *
 * Avant : une seule collection, sans propriétaire ; les réglages de chaque
 * série (suivi, surnom, niveaux, classeur, couleur, compteurs) sur la série
 * elle-même ; aucune catégorie.
 *
 * Après : chaque ligne de collection appartient à un compte (`userId`) ; les
 * réglages vivent dans `userSeries` ; chaque série a une catégorie, un statut
 * et un auteur.
 *
 * `adoptLegacyData` confie tout ce qui n'a pas de propriétaire au compte donné.
 * Elle ne supprime aucune donnée de collection, se reconnaît à l'absence des
 * nouveaux champs, et peut donc être relancée sans effet.
 */
export const DEFAULT_CATEGORY = {
  slug: 'pokemon',
  name: 'Pokémon',
  publisher: 'The Pokémon Company',
  icon: '⚡',
  color: '#f5b301',
  description: 'Le jeu de cartes à collectionner Pokémon',
};

export async function ensureDefaultCategory(actor = null) {
  const now = new Date();
  const signature = actorOf(actor);
  return col.categories().findOneAndUpdate(
    { slug: DEFAULT_CATEGORY.slug },
    {
      $setOnInsert: {
        ...DEFAULT_CATEGORY,
        status: 'published',
        order: 0,
        createdAt: now,
        updatedAt: now,
        createdBy: signature,
        updatedBy: signature,
        publishedAt: now,
        publishedBy: signature,
      },
    },
    { upsert: true, returnDocument: 'after' },
  );
}
