/*
 * Une feuille a deux faces. En avant, la page de **droite** se lève sur la
 * reliure, et son dos — la nouvelle page de gauche — retombe sur l'ancienne. La
 * page de droite suivante était dessous. En arrière, tout est inversé. Une page
 * à la fois : c'est celle de droite, la reliure reste à sa gauche.
 *
 * Pour un côté du classeur, rend la classe de la page qui arrive et de celle qui part.
 */
export function leafTurn(direction, index, double) {
  if (!direction) return null;
  const right = double ? index === 1 : true;
  if (right) {
    return direction === 'next'
      ? { arriving: 'tpl-leaf-beneath', leaving: 'tpl-leaf-lift-right' }
      : { arriving: 'tpl-leaf-land-right', leaving: 'tpl-leaf-covered' };
  }
  return direction === 'next'
    ? { arriving: 'tpl-leaf-land-left', leaving: 'tpl-leaf-covered' }
    : { arriving: 'tpl-leaf-beneath', leaving: 'tpl-leaf-lift-left' };
}
