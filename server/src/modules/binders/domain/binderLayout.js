import { volumeOf } from './pocketPlan.js';

/**
 * Pages visibles d'un seul coup d'œil, comme dans un vrai classeur ouvert.
 *
 * En double page, la page 1 est seule à droite — à sa gauche, le carton de
 * couverture. Ensuite les pages se font face deux par deux (2-3, 4-5, …). Si la
 * dernière page tombe à gauche, c'est le carton du dos qui occupe la droite.
 * Quand la série tient en plusieurs tomes, chacun s'ouvre et se ferme ainsi.
 */
export function sheetFor(page, pages, spread, volumePages = pages) {
  if (spread !== 2) return { anchor: page, slots: [{ page }] };
  const { page: local, first, last } = volumeOf(page, volumePages);
  if (local === 1) return { anchor: first, slots: [{ cover: 'left' }, { page: first }] };
  const left = local % 2 === 0 ? page : page - 1;
  const right = left + 1;
  return {
    anchor: left,
    slots: [{ page: left }, right <= last ? { page: right } : { cover: 'right' }],
  };
}

const sheetsOf = (pages) => (pages <= 1 ? 1 : 1 + Math.ceil((pages - 1) / 2));

/** Feuilleter : combien de feuilles, laquelle est ouverte, où mènent les flèches. */
export function binderNav(spread, page, anchor, pages, volumePages = pages) {
  if (spread !== 2) {
    return { sheets: pages, sheetIndex: page, prev: page > 1 ? page - 1 : null, next: page < pages ? page + 1 : null };
  }
  const { volume, page: local, first, last } = volumeOf(anchor, volumePages);
  const onCover = local === 1;
  // Le dernier feuillet tourné, on ouvre le tome suivant.
  const next = Math.min(onCover ? anchor + 1 : anchor + 2, last + 1);
  return {
    sheets: sheetsOf(volumePages) * Math.ceil(pages / volumePages),
    sheetIndex: (volume - 1) * sheetsOf(volumePages) + (onCover ? 1 : Math.floor(local / 2) + 1),
    prev: onCover ? (first > 1 ? first - 1 : null) : Math.max(first, anchor - 2),
    next: next <= pages ? next : null,
  };
}
