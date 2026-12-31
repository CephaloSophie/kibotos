import { bookSeries } from './bookSeries.js';

/**
 * Le sommaire du carnet : une ligne par série, sans ses cartes. `stamp` dit au
 * téléphone lesquelles il a déjà ; il ne redemande que les autres.
 */
export async function listBookSeries({ scope }) {
  const found = await bookSeries(scope);
  return {
    data: found.map(({ series, state, stamp, goal, binder }) => ({
      id: series._id,
      stamp,
      name: series.name,
      alias: state.alias ?? null,
      code: series.code ?? series.setNumber ?? null,
      language: series.language ?? null,
      categoryId: series.categoryId ?? null,
      tracked: state.tracked === true,
      runs: state.runs ?? 1,
      goal: goal ? { key: goal.key, name: goal.name, short: goal.short } : null,
      place: binder.place ?? null,
      total: series.totalCards ?? 0,
      owned: state.stats?.ownedDistinct ?? 0,
    })),
  };
}
