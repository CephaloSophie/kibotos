import { COVER_GRAIN } from './binderThemes.js';

/*
 * Un classeur vu de face : couverture à la couleur ou à la matière choisie,
 * dos à anneaux sur la gauche, titre et informations selon sa mise en page.
 * C'est la forme sous laquelle « Mes séries » se range sur l'étagère : un
 * classeur par série, ou un par niveau une fois dépliée.
 */

/** Le fond : grain du carton, matière éventuelle, puis le dégradé. */
export function coverStyle(theme) {
  const layers = [COVER_GRAIN, theme.texture, `linear-gradient(150deg, ${theme.from}, ${theme.to})`].filter(Boolean);
  return { background: layers.join(', '), color: theme.ink };
}
