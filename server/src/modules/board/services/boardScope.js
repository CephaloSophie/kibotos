import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { loadVisibleSeries } from '../../series/services/loadSeries.js';
import { userStateOf } from '../../series/services/userState.js';

async function seriesScope(rawId, user) {
  const series = await loadVisibleSeries(rawId, user, {
    projection: { name: 1, setNumber: 1, totalCards: 1, catalogValueEur: 1, ownerId: 1, status: 1 },
  });
  const state = await userStateOf(user._id, series._id);
  return {
    scope: { kind: 'series', id: series._id, name: series.name, subtitle: state?.alias ?? series.setNumber },
    match: { seriesId: series._id },
    levels: state?.stats?.levels ?? [],
    catalog: {
      match: { seriesId: series._id },
      cards: series.totalCards ?? 0,
      valueEur: state?.stats ? state.stats.catalogValueEur ?? 0 : series.catalogValueEur ?? 0,
    },
  };
}

async function favoriteScope(rawId, user) {
  const _id = oid(rawId, 'favori');
  const favorite = await col.favorites().findOne({ _id, userId: user._id });
  if (!favorite) throw new HttpError(404, 'Liste de favoris introuvable');
  return {
    scope: { kind: 'favorite', id: _id, name: favorite.name, subtitle: 'Liste de favoris' },
    match: { favoriteIds: _id },
  };
}

const tagScope = (tag, inCategory) => ({
  scope: { kind: 'tag', id: null, name: tag, subtitle: 'Étiquette' },
  match: { tags: tag, ...inCategory },
});

/** Le catalogue d'un collectionneur : les séries qu'il suit ou entame. */
async function collectionScope(userId, inCategory) {
  const states = await col.userSeries().find({ userId, ...inCategory }, {
    projection: { seriesId: 1, totalCards: 1, 'stats.catalogValueEur': 1 },
  }).toArray();
  return {
    scope: { kind: 'global', id: null, name: 'Toute la collection', subtitle: null },
    match: { ...inCategory },
    catalog: {
      match: { seriesId: { $in: states.map((s) => s.seriesId) } },
      cards: states.reduce((n, s) => n + (s.totalCards ?? 0), 0),
      valueEur: states.reduce((n, s) => n + (s.stats?.catalogValueEur ?? 0), 0),
    },
  };
}

/**
 * Ce que le tableau de bord mesure : `seriesId`, `favorite`, `tag`, ou la
 * collection entière.
 *
 * @returns {{ scope, match, catalog, levels }} `match` filtre les cartes
 *   possédées ; `catalog` (null pour un favori ou une étiquette) est ce qu'il y
 *   aurait à posséder. La catégorie active délimite la collection entière et les
 *   étiquettes ; une série ou une liste de favoris se suffit à elle-même.
 */
export async function boardScope({ user, scope, query }) {
  const inCategory = scope.categoryId ? { categoryId: scope.categoryId } : {};
  const found = query.seriesId ? await seriesScope(query.seriesId, user)
    : query.favorite ? await favoriteScope(query.favorite, user)
      : query.tag ? tagScope(String(query.tag), inCategory)
        : await collectionScope(user._id, inCategory);
  return { catalog: null, levels: null, ...found, match: { userId: user._id, ...found.match } };
}
