import { coverOf } from '../../binders/domain/covers.js';
import { binderAtLevel } from '../../binders/domain/physicalBinder.js';
import { plainText, searchWords } from '../../../shared/format/search.js';
import { progressOf } from './goals.js';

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

/** Une entrée du mur par classeur : ce que `binderWall` range, et la série d'où il vient. */
export const wallEntries = (list) => shelfBinders(list, { expand: true }).map(({ series, level }) => {
  const { owned, total, valueEur } = progressOf(series, level);
  return {
    id: `${series._id}:${level}`,
    series, level, owned, total,
    // Jamais arrondi au-dessus : 99,9 % n'est pas une série finie.
    percent: total ? Math.min(100, Math.floor((owned / total) * 100)) : 0,
    value: valueEur ?? 0,
    title: coverOf(series, level).title,
    place: binderAtLevel(series, level).place ?? '',
    starred: Boolean(series.starred?.includes(level)),
    text: plainText(`${coverOf(series, level).title} ${series.name} ${series.code ?? ''} ${series.setNumber ?? ''}`),
  };
});

/** « ecarlate 151 » : tous les mots, sans accent. */
export const wallFilter = (entries, { search, starred }) => {
  const words = searchWords(search);
  return entries.filter((entry) => (!starred || entry.starred) && words.every((word) => entry.text.includes(word)));
};
