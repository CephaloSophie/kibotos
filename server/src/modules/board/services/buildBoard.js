import { col } from '../../../core/database/collections.js';
import { percent1, round2 } from '../../../core/numbers.js';
import { boardFacets } from '../domain/boardFacets.js';
import { ownedCard } from '../domain/ownedCard.js';
import { boardScope } from './boardScope.js';
import { dearestMissing } from './dearestMissing.js';
import { favoriteSummaries } from './favoriteSummaries.js';
import { rarestOwned } from './rarestOwned.js';
import { trackedSummaries } from './trackedSummaries.js';

/**
 * Tableau de bord, global ou ramené à un périmètre.
 *
 * Un seul calcul sert les trois écrans — toute la collection, une série, une
 * liste de favoris — pour que les mêmes mesures soient dites de la même façon
 * partout.
 */
export async function buildBoard(request) {
  const { scope, match, catalog, levels } = await boardScope(request);
  const [[facets], rarest, missingTop, favorites, series] = await Promise.all([
    col.items().aggregate(boardFacets(match), { allowDiskUse: true }).toArray(),
    rarestOwned(match, catalog),
    dearestMissing(match, catalog),
    favoriteSummaries(request.scope.userId, match),
    scope.kind === 'global' ? trackedSummaries(request.scope) : [],
  ]);

  const totals = facets.totals[0] ?? {};
  const owned = totals.cards ?? 0;
  const copies = totals.copies ?? 0;

  return {
    scope,
    counts: {
      catalog: catalog ? catalog.cards : owned,
      owned,
      copies,
      singles: totals.singles ?? 0,
      duplicatedCards: totals.duplicatedCards ?? 0,
      duplicatedCopies: totals.duplicatedCopies ?? 0,
      extraCopies: totals.extraCopies ?? 0,
      maxCopies: totals.maxCopies ?? 0,
      missing: catalog ? Math.max(0, catalog.cards - owned) : null,
      completion: catalog?.cards ? percent1(owned, catalog.cards) : null,
    },
    value: {
      ownedEur: round2(totals.valueEur),
      distinctEur: round2(totals.unitValueEur),
      extraEur: round2(totals.extraValueEur),
      catalogEur: catalog ? round2(catalog.valueEur) : null,
      averageEur: owned ? round2((totals.valueEur ?? 0) / copies) : 0,
    },
    highlights: {
      valuable: facets.valuable.map(ownedCard),
      duplicated: facets.duplicated.map(ownedCard),
      latest: facets.latest.map(ownedCard),
      rarest,
      missingTop,
    },
    distribution: {
      quantities: facets.quantities.map((q) => ({ quantity: q._id, cards: q.cards, copies: q.copies })),
      rarities: facets.rarities.map((r) => ({ rarity: r._id, cards: r.cards, copies: r.copies, valueEur: round2(r.valueEur) })),
    },
    timeline: facets.timeline.map((m) => ({ month: m._id, copies: m.copies })),
    tags: facets.tags.map((t) => ({ tag: t._id, cards: t.cards, copies: t.copies })),
    favorites,
    series,
    levels,
  };
}
