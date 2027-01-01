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
 * On s'arrête à la première pochette garnie. Si on sort du classeur — ou du
 * tome — sans rien trouver, la pochette reste noire.
 *
 * Ce fichier ne dépend de rien : l'application mobile l'embarque aussi (mobile/app/src/parties/regles.js).
 *
 * @param isOwnedAt  (pochette) → est-elle garnie ? Les numéros sont ceux de `pocketPlan.js`.
 * @param first,last les pages du tome où l'on se trouve
 */
export function seeThroughPosition(page, slot, { rows, cols }, isOwnedAt, first, last) {
  const pageSize = rows * cols;
  const row = Math.floor(slot / cols);
  const col = slot % cols;
  const dir = page % 2 === 1 ? 1 : -1;

  for (let depth = 1; depth <= last - first; depth += 1) {
    const target = page + dir * depth;
    if (target < first || target > last) break;
    const mirrored = depth % 2 === 1 ? cols - 1 - col : col;
    const pos = (target - 1) * pageSize + row * cols + mirrored;
    if (isOwnedAt(pos)) return { pos, depth, page: target };
  }
  return null;
}
