/**
 * Graphiques du tableau de bord, en SVG, sans dépendance.
 *
 * Trois règles tenues partout :
 *
 * - **une seule teinte par graphique** — toutes les mesures ici sont des
 *   grandeurs, jamais des identités : la couleur dit « plus » ou « moins »,
 *   pas « qui » ;
 * - **chaque barre porte sa valeur écrite** — sur fond clair, les premiers pas
 *   de l'échelle passent sous 3:1 de contraste ; rien ne doit se lire à la
 *   couleur seule ;
 * - **axes et grilles en retrait** — ce sont les données qu'on regarde.
 */
const VIZ = ['var(--viz-1)', 'var(--viz-2)', 'var(--viz-3)', 'var(--viz-4)', 'var(--viz-5)'];

/** Pas de l'échelle séquentielle : `rank` sur `total`, du plus faible au plus fort. */
export const vizStep = (rank, total) => {
  if (total <= 1) return VIZ[2];
  const i = Math.round((rank / (total - 1)) * (VIZ.length - 1));
  return VIZ[Math.max(0, Math.min(VIZ.length - 1, i))];
};
