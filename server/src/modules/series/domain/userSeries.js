/** Champs de la série recopiés sur la ligne du collectionneur. */
export const seriesMirror = (series) => ({
  categoryId: series.categoryId ?? null,
  name: series.name,
  setNumber: series.setNumber,
  code: series.code ?? null,
  language: series.language ?? null,
  totalCards: series.totalCards ?? 0,
  custom: !!series.ownerId,
});

/** Réglages par défaut d'une série tant que le collectionneur n'y a pas touché. */
export const USER_SERIES_DEFAULTS = {
  tracked: false,
  trackedAt: null,
  alias: null,
  runs: 1,
  runLabels: {},
  binder: null,
  theme: null,
  goal: null,
  notes: null,
};
