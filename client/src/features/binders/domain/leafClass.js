/*
 * Quelle planche tourne, et autour de quel bord.
 *
 * En avant, la feuille qu'on vient de rabattre devient la page de **gauche** :
 * c'est elle qui pivote, sur son bord droit — la reliure. La page de droite ne
 * tourne pas, elle se découvre. En arrière, tout est inversé.
 */
export function leafClass(turn, index, double) {
  if (!turn) return null;
  if (!double) return turn === 'next' ? 'tpl-leaf-fall-left' : 'tpl-leaf-fall-right';
  if (turn === 'next') return index === 0 ? 'tpl-leaf-fall-left' : 'tpl-leaf-reveal';
  return index === 1 ? 'tpl-leaf-fall-right' : 'tpl-leaf-reveal';
}
