import { cached, userKey } from '../../../core/cache/statsCache.js';
import { col } from '../../../core/database/collections.js';
import { collectionMatch } from '../domain/collectionQuery.js';

/**
 * Toutes les cartes possédées, hors contexte de série.
 *
 * La requête porte directement sur `items` : filtres et tri tombent sur des
 * champs indexés, et seuls les documents de la page sont remis en forme.
 * Le total et les sommes sont servis à part (/summary) pour ne pas retarder
 * l'affichage de la grille.
 */
/**
 * Résout le filtre d'une recherche : on tente d'abord le préfixe (servi par
 * l'index), et on bascule sur « contient » seulement s'il ne ressort rien.
 */
export async function resolveMatch(req) {
  const query = req.query;
  const { match } = collectionMatch(query, { scope: req.scope });
  if (!query.q) return match;
  const hit = await col.items().findOne(match, { projection: { _id: 1 } });
  if (hit) return match;
  return collectionMatch(query, { contains: true, scope: req.scope }).match;
}

/** Nombre total de la sélection : exact, mis en cache par collectionneur. */
export async function countFor(userId, match) {
  return cached(userKey(userId, 'count', JSON.stringify(match)), () => col.items().countDocuments(match));
}

/** Vrai si le filtre ne fait que délimiter le périmètre (collectionneur, catégorie). */
export const scopeOnly = (match) => Object.keys(match).every((k) => k === 'userId' || k === 'categoryId');
