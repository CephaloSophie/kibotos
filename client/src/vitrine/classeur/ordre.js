/* L'ordre des pages, de la couverture au dos, et leur ancre dans l'adresse. */
export const ANCRES = {
  couverture: '', p0: 'entrer', p1: 'bienvenue', p2: 'classeurs', p3: 'page-complete', p4: 'themes',
  p5: 'demonstration', p6: 'plein-ecran', p7: 'ordinateur', p8: 'lecteur', p9: 'echanges',
  p10: 'votre-classeur', p11: 'bibliotheque', p12: 'series', p13: 'commencer', dos: 'cephalo-sophie',
};
export const ORDRE = Object.keys(ANCRES);
/** Les cartons du classeur : sa couverture, son dos et leurs faces intérieures. */
export const CARTONS = new Set(['couverture', 'p0', 'p13', 'dos']);

/* Une section par double page. */
const pageDe = (id) => Number(/^p(\d+)$/.exec(id)?.[1] ?? -1);
const DERNIERE_PAGE = ORDRE.length - 3;
/** La première page de chaque section. */
export const DEBUT_SECTION = ORDRE.filter((id) => pageDe(id) >= 0 && pageDe(id) % 2 === 0);

/*
 * En double page, un feuillet porte deux pages. La couverture et le dos sont
 * des planches, plus grandes que les feuilles. Chaque feuillet porte
 * l'intercalaire de la double page qu'il couvre, à sa droite.
 */
export const FEUILLETS_DOUBLE = DEBUT_SECTION.map((_, k) => ({
  cle: `f${k}`,
  recto: ORDRE[2 * k],
  verso: ORDRE[2 * k + 1],
  ...(k === 0 ? { planche: true } : { section: k - 1 }),
})).concat({ cle: `f${DEBUT_SECTION.length}`, planche: true, recto: `p${DERNIERE_PAGE}`, verso: 'dos', section: DEBUT_SECTION.length - 1 });
const MAX_DOUBLE = FEUILLETS_DOUBLE.length;

/** Le dernier état du classeur : le nombre de feuillets, ou la dernière page. */
export const dernierEtat = (mode) => (mode === 'double' ? MAX_DOUBLE : ORDRE.length - 1);

/** Les pages qu'on voit à un état donné. */
export function pagesVues(etat, mode) {
  if (mode === 'simple') return [ORDRE[etat]];
  if (etat <= 0) return ['couverture'];
  if (etat >= MAX_DOUBLE) return ['dos'];
  return [ORDRE[2 * etat - 1], ORDRE[2 * etat]];
}

/** L'état qui montre une page. */
export function etatDe(id, mode) {
  const i = Math.max(0, ORDRE.indexOf(id));
  if (mode === 'simple') return i;
  if (id === 'dos') return MAX_DOUBLE;
  return Math.ceil(i / 2);
}

/** La section d'une page, ou −1 pour la couverture et le dos. */
export const sectionDe = (id) => Math.floor(pageDe(id) / 2);
