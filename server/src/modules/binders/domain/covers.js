import { HttpError } from '../../../core/http/HttpError.js';
import { MAX_LEVELS } from '../../series/domain/levels.js';
import { parseColor } from './physicalBinder.js';

/*
 * Couvertures qu'on peut donner à un classeur. Le serveur ne connaît que les
 * clés — les couleurs elles-mêmes sont décrites côté client
 * (client/src/features/binders/domain/binderThemes.js), qui doit garder la même
 * liste — et la couleur libre, `#c0392b` : celle du vrai classeur, quand aucune
 * des vingt-quatre ne lui ressemble.
 */
export const BINDER_THEMES = [
  'classique', 'ecarlate', 'ocean', 'foret', 'soleil', 'amethyste',
  'corail', 'glace', 'nuit', 'rose', 'ardoise', 'cuivre',
  'bordeaux', 'lagon', 'menthe', 'lavande', 'or', 'argent',
  'cuir', 'kraft', 'carbone', 'holo', 'denim', 'marbre',
];

export const isCoverTheme = (key) => BINDER_THEMES.includes(key) || (typeof key === 'string' && parseColor(key) === key);

/**
 * La couverture de chaque classeur d'une série (un classeur par niveau),
 * choisie par le collectionneur : `userSeries.covers = { "2": { theme, layout,
 * title, show } }`. Le classeur 1 prend sa couleur dans `userSeries.theme`, la
 * couleur de la série partout ailleurs.
 */
export const COVER_LAYOUTS = ['classique', 'bandeau', 'tranche', 'centre'];
export const COVER_FIELDS = ['serie', 'code', 'pourcentage', 'cartes', 'fois', 'valeur'];
export const COVER_TITLE_MAX = 40;

/** Couvertures : { niveau: { theme, layout, title, show } } ; null efface tout. */
export function parseCovers(raw) {
  if (raw === null) return {};
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new HttpError(400, '« covers » doit être un objet { niveau: couverture }');
  }
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    const level = Number(key);
    if (!Number.isInteger(level) || level < 1 || level > MAX_LEVELS) {
      throw new HttpError(400, `Classeur inconnu « ${String(key).slice(0, 10)} » : de 1 à ${MAX_LEVELS}`);
    }
    if (value === null) continue;
    if (typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, `Couverture du classeur ${level} invalide`);
    const cover = {};
    if (value.theme !== undefined && value.theme !== null && value.theme !== '') {
      const theme = String(value.theme).toLowerCase();
      if (!isCoverTheme(theme)) throw new HttpError(400, `Couverture inconnue « ${theme.slice(0, 30)} »`);
      cover.theme = theme;
    }
    if (value.layout !== undefined && value.layout !== null && value.layout !== '') {
      if (!COVER_LAYOUTS.includes(String(value.layout))) throw new HttpError(400, `Mise en page inconnue « ${String(value.layout).slice(0, 30)} »`);
      cover.layout = String(value.layout);
    }
    if (typeof value.title === 'string' && value.title.trim()) cover.title = value.title.trim().slice(0, COVER_TITLE_MAX);
    if (value.show !== undefined && value.show !== null) {
      if (!Array.isArray(value.show)) throw new HttpError(400, '« show » doit être une liste');
      const unknown = value.show.find((f) => !COVER_FIELDS.includes(f));
      if (unknown !== undefined) throw new HttpError(400, `Information inconnue « ${String(unknown).slice(0, 30)} »`);
      cover.show = COVER_FIELDS.filter((f) => value.show.includes(f));
    }
    if (Object.keys(cover).length) out[level] = cover;
  }
  return out;
}
