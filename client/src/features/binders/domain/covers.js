import { binderTheme } from './binderThemes.js';

/** Ce qui peut s'afficher sur une couverture, et la mise en page. Mêmes clés que server/src/modules/binders/domain/covers.js. */
export const COVER_LAYOUTS = [
  { key: 'classique', label: 'Classique', hint: 'Étiquette en bas, jauge dessous' },
  { key: 'bandeau', label: 'Bandeau', hint: 'Titre sur une bande en travers' },
  { key: 'tranche', label: 'Tranche', hint: 'Titre debout, comme sur un dos' },
  { key: 'centre', label: 'Centrée', hint: 'Grand pourcentage au milieu' },
];

export const COVER_FIELDS = [
  { key: 'serie', label: 'Nom de la série' },
  { key: 'code', label: 'Code' },
  { key: 'pourcentage', label: 'Pourcentage' },
  { key: 'cartes', label: 'Cartes' },
  { key: 'fois', label: 'Nombre de fois' },
  { key: 'valeur', label: 'Valeur' },
];

export const DEFAULT_SHOW = ['serie', 'code', 'pourcentage', 'cartes', 'fois'];

export const COVER_TITLE_MAX = 40;

/** Le titre d'un classeur quand on ne lui en donne pas : le nom du niveau, sinon le surnom, sinon la série. */
export function defaultCoverTitle(series, level = 1) {
  const labels = series?.runLabels ?? {};
  return labels[level] || labels[String(level)] || (level === 1 ? series?.alias : null) || series?.name || '';
}

/** Tout ce qu'il faut pour dessiner la couverture du classeur n. */
export function coverOf(series, level = 1) {
  const c = series?.covers?.[level] ?? series?.covers?.[String(level)] ?? {};
  return {
    level,
    theme: binderTheme(series, level),
    layout: COVER_LAYOUTS.some((l) => l.key === c.layout) ? c.layout : 'classique',
    title: c.title || defaultCoverTitle(series, level),
    show: new Set(c.show ?? DEFAULT_SHOW),
  };
}
