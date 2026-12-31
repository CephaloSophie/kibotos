import { col } from '../../../../core/database/collections.js';
import { loadSeries } from './loadCatalogSeries.js';

const BRIEF = { _id: 0, index: 1, number: 1, name: 1, rarity: 1, versions: 1 };

/** Les objectifs d'une série, et toutes ses cartes réduites à ce qu'il faut pour les composer. */
export async function getSeriesGoals({ params }) {
  const series = await loadSeries(params.id);
  const cards = await col.cards().find({ seriesId: series._id }, { projection: BRIEF }).sort({ index: 1 }).toArray();
  return {
    goals: series.goals ?? [],
    counts: series.goalCounts ?? {},
    cards: cards.map((card) => ({ ...card, versions: card.versions ?? [] })),
  };
}
