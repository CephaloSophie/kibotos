import { clampInt } from '../../../core/numbers.js';

/** Format de classeur : grille par page, simple ou double page, transparence. */
export function normalizeBinder(raw) {
  const flag = raw?.transparent;
  return {
    rows: clampInt(raw?.rows, 1, 6, 3),
    cols: clampInt(raw?.cols, 1, 6, 3),
    spread: Number.parseInt(raw?.spread, 10) === 2 ? 2 : 1,
    transparent: flag === true || flag === 'true' || flag === 1 || flag === '1',
  };
}

/**
 * Ce qu'une pochette vide laisse voir, dans un classeur transparent.
 *
 * Une pochette a **deux faces** : la page 1 et la page 2 sont les deux côtés
 * de la même feuille. En 3 × 3, la pochette 1 de la page 1 est la pochette 3
 * de la page 2 — mêmes rangées, **colonnes inversées**, puisqu'on la regarde
 * par l'autre côté.
 *
 * D'où le sens du regard, donné par la parité de la page :
 *
 * - page **impaire** (celle de droite, non retournée) — on regarde vers les
 *   pages suivantes : P+1, P+2, P+3…
 * - page **paire** (celle de gauche, déjà retournée) — on regarde vers les
 *   précédentes : P−1, P−2, P−3…
 *
 * À chaque feuille traversée, deux choses changent :
 *
 * 1. les **colonnes s'inversent** une fois sur deux (profondeur impaire) ;
 * 2. la **face** alterne — profondeur impaire : c'est le **dos** de la carte
 *    (on voit la pochette d'en face par l'arrière) ; paire : son **recto**.
 *
 * On s'arrête à la première pochette garnie. Si on sort du classeur sans rien
 * trouver, la pochette reste noire.
 */
export function seeThroughPosition(page, slot, { rows, cols }, isOwnedAt, limit, pages) {
  const pageSize = rows * cols;
  const row = Math.floor(slot / cols);
  const col = slot % cols;
  const dir = page % 2 === 1 ? 1 : -1;

  for (let depth = 1; depth <= pages; depth += 1) {
    const target = page + dir * depth;
    if (target < 1 || target > pages) break;
    const mirrored = depth % 2 === 1 ? cols - 1 - col : col;
    const pos = (target - 1) * pageSize + row * cols + mirrored;
    if (pos >= 0 && pos < limit && isOwnedAt(pos)) return { pos, depth, page: target };
  }
  return null;
}

/**
 * Pages visibles d'un seul coup d'œil, comme dans un vrai classeur ouvert.
 *
 * En double page, la page 1 est seule à droite — à sa gauche, le carton de
 * couverture. Ensuite les pages se font face deux par deux (2-3, 4-5, …). Si la
 * dernière page tombe à gauche, c'est le carton du dos qui occupe la droite.
 */
export function sheetFor(page, pages, spread) {
  if (spread !== 2) return { anchor: page, slots: [{ page }] };
  if (page <= 1) return { anchor: 1, slots: [{ cover: 'left' }, { page: 1 }] };
  const left = page % 2 === 0 ? page : page - 1;
  const right = left + 1;
  return {
    anchor: left,
    slots: [{ page: left }, right <= pages ? { page: right } : { cover: 'right' }],
  };
}
