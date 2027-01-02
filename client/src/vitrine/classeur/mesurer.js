/* Hauteur d'une page sur sa largeur : trois rangées de trois pochettes de 63 × 88 mm, et la bande d'étiquette. */
const PROPORTION = 1.38;
/** Ce que la barre du haut et le pied prennent à l'écran. */
export const MARGES = { simple: { haut: 54, bas: 62 }, double: { haut: 68, bas: 30 } };
/* En dessous, une page se lirait mal : elle garde sa largeur et défile en elle-même (téléphone couché). */
const LARGEUR_LISIBLE = 290;

/** Une ou deux pages, et leur taille : ce que la fenêtre permet en gardant le texte lisible. */
export function mesurer() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Double page : deux pages, les intercalaires qui dépassent des deux côtés, le carton qui déborde.
  const { haut, bas } = MARGES.double;
  const pwDouble = Math.min((vw - 24) / 2.2, (vh - haut - bas - 8) / (PROPORTION * 1.04));
  if (vw >= 900 && pwDouble >= 340) return { mode: 'double', pw: Math.floor(pwDouble), ph: Math.floor(pwDouble * PROPORTION) };

  const largeur = Math.min(vw - 16, 640);
  const hauteur = vh - MARGES.simple.haut - MARGES.simple.bas - 12;
  const pw = hauteur / 1.32 < LARGEUR_LISIBLE ? Math.min(largeur, 460) : Math.min(largeur, hauteur / 1.32);
  return { mode: 'simple', pw: Math.floor(pw), ph: Math.floor(Math.min(hauteur, pw * 1.78)) };
}
