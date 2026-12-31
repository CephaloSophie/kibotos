/**
 * Les classeurs à ranger sur l'étagère. Repliée : un par série, sans niveau.
 * Dépliée : un par fois ; si l'on ne veut que les favoris, seuls ceux qui
 * portent un cœur, pas les autres classeurs de la même série.
 */
export const shelfBinders = (list, { expand, starred }) => list.flatMap((series) => {
  if (!expand) return [{ series }];
  const levels = Array.from({ length: Math.max(1, series.runs ?? 1) }, (_, i) => i + 1);
  return levels.filter((n) => !starred || series.starred?.includes(n)).map((level) => ({ series, level }));
});
