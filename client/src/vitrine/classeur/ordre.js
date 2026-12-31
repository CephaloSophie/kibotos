/* L'ordre des pages, de la couverture au dos, et leur ancre dans l'adresse. */
export const ORDRE = ['couverture', 'p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'dos'];
export const ANCRES = {
  couverture: '', p0: 'entrer', p1: 'bienvenue', p2: 'classeurs', p3: 'plusieurs-fois', p4: 'themes',
  p5: 'demonstration', p6: 'lecteur', p7: 'tableaux-de-bord', p8: 'collections', p9: 'echanges',
  p10: 'partout', p11: 'commencer', dos: 'cephalo-sophie',
};
/** Les cartons noir mat. */
export const SOMBRES = new Set(['couverture', 'p0', 'p11', 'dos']);
/** La première page de chaque section. */
export const DEBUT_SECTION = ['p0', 'p2', 'p4', 'p6', 'p8', 'p10'];

/* En double page : la couverture (et au dos, l'intérieur du carton) sont des planches, plus grandes que les pages. */
export const FEUILLETS_DOUBLE = [
  { cle: 'f0', planche: true, recto: 'couverture', verso: 'p0' },
  { cle: 'f1', recto: 'p1', verso: 'p2', section: 0 },
  { cle: 'f2', recto: 'p3', verso: 'p4', section: 1 },
  { cle: 'f3', recto: 'p5', verso: 'p6', section: 2 },
  { cle: 'f4', recto: 'p7', verso: 'p8', section: 3 },
  { cle: 'f5', recto: 'p9', verso: 'p10', section: 4 },
  { cle: 'f6', planche: true, recto: 'p11', verso: 'dos', section: 5 },
];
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
  if (id === 'couverture') return 0;
  if (id === 'dos') return MAX_DOUBLE;
  return Math.floor((i - 1) / 2) + 1;
}

/** La section d'une page, ou −1 pour la couverture et le dos. */
export function sectionDe(id) {
  const m = /^p(\d+)$/.exec(id);
  return m ? Math.floor(Number(m[1]) / 2) : -1;
}
