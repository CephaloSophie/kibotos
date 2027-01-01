import { col } from '../../../core/database/collections.js';
import { cardIdentifier } from '../../cards/domain/cardIdentifier.js';
import { itemLookup } from '../../cards/domain/itemLookup.js';
import { countPrintings } from '../../collection/domain/printings.js';
import { seriesBackImage } from '../../media/services/imageStorage.js';
import { signedImage } from '../../media/services/signedLinks.js';
import { boosterOf } from '../domain/booster.js';
import { loadVisibleSeries } from './loadSeries.js';
import { mergeUserState, userStateOf } from './userState.js';

export async function getDeck({ user, params }) {
  const userId = user._id;
  const series = await loadVisibleSeries(params.id, user);
  const merged = mergeUserState(series, await userStateOf(userId, series._id), userId);

  const rows = await col.cards().aggregate([
    { $match: { seriesId: series._id } },
    { $sort: { index: 1, _id: 1 } },
    { $limit: DECK_MAX + 1 },
    itemLookup(userId, { quantity: 1, favoriteIds: 1, firstAcquiredAt: 1, lastAcquiredAt: 1, 'copies.version': 1 }),
    {
      $project: {
        index: 1, number: 1, name: 1, rarity: 1, illustrator: 1, priceEur: 1, image: 1, identifier: 1,
        versions: 1, goals: 1,
        item: { $first: '$item' },
      },
    },
  ]).toArray();

  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
  const cards = rows.slice(0, DECK_MAX).map((c) => ({
    id: c._id,
    index: c.index,
    number: c.number ?? String(c.index),
    identifier: c.identifier ?? cardIdentifier(series, c.number),
    name: c.name,
    rarity: c.rarity ?? null,
    illustrator: c.illustrator ?? null,
    price: c.priceEur ?? 0,
    image: signedImage(c.image, series),
    qty: c.item?.quantity ?? 0,
    // Tirages : ceux qui existent, combien d'exemplaires de chacun, et les objectifs qui les demandent.
    versions: c.versions ?? [],
    held: countPrintings(c.item?.copies, c.versions),
    goals: c.goals ?? [],
    favorites: (c.item?.favoriteIds ?? []).map(String),
    firstAt: day(c.item?.firstAcquiredAt),
    lastAt: day(c.item?.lastAcquiredAt),
  }));

  const stats = merged.stats ?? {};
  return {
    series: {
      id: series._id,
      name: series.name,
      code: series.code ?? series.setNumber,
      setNumber: series.setNumber,
      language: series.language ?? null,
      printedTotal: series.printedTotal ?? null,
      categoryId: series.categoryId ?? null,
      alias: merged.alias,
      theme: merged.theme,
      runs: merged.runs,
      runLabels: merged.runLabels,
      covers: merged.covers,
      booster: boosterOf(series),
      tracked: merged.tracked,
      custom: merged.custom,
      binder: merged.binder,
      binders: merged.binders,
      accueil: merged.accueil,
      goals: merged.goals,
      goal: merged.goal,
      // Le dos que montre une pochette transparente (section 9), si la série en fournit un.
      dos: (() => { const d = seriesBackImage(series); return d ? signedImage(d.slice(1), series) : null; })(),
      total: series.totalCards ?? cards.length,
      owned: stats.ownedDistinct ?? 0,
      ownedQty: stats.ownedQty ?? 0,
      valueEur: stats.valueEur ?? 0,
      levels: stats.levels ?? [],
    },
    cards,
    truncated: rows.length > DECK_MAX,
  };
}

/**
 * Une série entière, en une requête : sa fiche, l'état du collectionneur et
 * toutes ses cartes, avec ce qu'il en possède. C'est ce que l'application
 * mobile charge pour afficher l'accueil, le classeur et les cartes d'une
 * série sans rien redemander ; les champs sont réduits au nécessaire.
 */
const DECK_MAX = 3000;
