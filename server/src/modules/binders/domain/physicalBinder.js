import { clampInt } from '../../../core/numbers.js';

/*
 * Ce qu'on règle pour que le classeur affiché soit celui qui est posé sur
 * l'étagère. Un réglage par classeur : celui du niveau 1 vit dans
 * `userSeries.binder`, les autres dans `userSeries.binders[n]`, et suivent le
 * premier tant qu'on n'y a pas touché.
 */
export const BINDER_ORDERS = ['rows', 'columns'];
/** Où vont les autres tirages d'une carte : à côté d'elle, ou après toutes les cartes. */
export const PRINTING_POCKETS = ['beside', 'end'];
/** Des anneaux, ou des pages cousues ; sans choix, l'écran garde sa propre reliure. */
export const BINDINGS = ['rings', 'sewn'];
export const MAX_SHEETS = 200;
const MAX_POCKET = 49_999;
const MAX_MARKS = 3000;
const MAX_GOALS = 12;
const PLACE_MAX = 60;

const isFlag = (value) => value === true || value === 'true' || value === 1 || value === '1';
const isPocket = (value) => Number.isInteger(value) && value >= 0 && value <= MAX_POCKET;
/** `12`, ou `12:Reverse` quand le tirage a sa pochette. */
const isKey = (value) => typeof value === 'string' && /^\d{1,6}(:.{1,60})?$/.test(value);

export const parseColor = (raw) => (/^#[0-9a-f]{6}$/i.test(String(raw ?? '')) ? String(raw).toLowerCase() : null);

function parsePlaced(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const used = new Set();
  return Object.fromEntries(Object.entries(raw).filter(([key, pocket]) => {
    if (!isKey(key) || !isPocket(pocket) || used.has(pocket) || used.size >= MAX_MARKS) return false;
    used.add(pocket);
    return true;
  }));
}

const listOf = (raw, valid) => (Array.isArray(raw) ? [...new Set(raw.filter(valid))].slice(0, MAX_MARKS) : []);

/** Ce que le collectionneur a changé de l'ordre des numéros, pour un objectif. */
function arrangement(raw) {
  const blanks = listOf(raw?.blanks, isPocket).sort((a, b) => a - b);
  const breaks = listOf(raw?.breaks, isKey);
  const placed = parsePlaced(raw?.placed);
  return {
    ...(blanks.length ? { blanks } : {}),
    ...(breaks.length ? { breaks } : {}),
    ...(Object.keys(placed).length ? { placed } : {}),
  };
}

/**
 * Un rangement par objectif (`all` : toute la série) : les pochettes d'un set
 * principal et celles d'un master set ne portent pas les mêmes numéros, et
 * regarder l'un ne doit pas déranger l'autre.
 */
function arrangements(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const kept = Object.entries(raw).slice(0, MAX_GOALS)
    .filter(([goal]) => /^[a-z0-9_-]{1,30}$/i.test(goal))
    .map(([goal, value]) => [goal, arrangement(value)])
    .filter(([, value]) => Object.keys(value).length);
  return kept.length ? { arrangements: Object.fromEntries(kept) } : {};
}

/** L'objet lui-même : ses feuilles, la couleur de ses pages, sa reliure, l'endroit où il est rangé. */
function object(raw) {
  const pageColor = parseColor(raw?.pageColor);
  const place = typeof raw?.place === 'string' ? raw.place.trim().slice(0, PLACE_MAX) : '';
  return {
    ...(Number.parseInt(raw?.sheets, 10) > 0 ? { sheets: clampInt(raw.sheets, 1, MAX_SHEETS, 1) } : {}),
    ...(pageColor ? { pageColor } : {}),
    ...(BINDINGS.includes(raw?.binding) ? { binding: raw.binding } : {}),
    ...(place ? { place } : {}),
  };
}

/**
 * Un classeur contrôlé. Les quatre premiers champs sont toujours là ; les
 * autres n'apparaissent que s'ils s'écartent du classeur ordinaire.
 */
export function normalizeBinder(raw) {
  return {
    rows: clampInt(raw?.rows, 1, 6, 3),
    cols: clampInt(raw?.cols, 1, 6, 3),
    spread: Number.parseInt(raw?.spread, 10) === 2 ? 2 : 1,
    transparent: isFlag(raw?.transparent),
    ...(raw?.order === 'columns' ? { order: 'columns' } : {}),
    ...(Number.parseInt(raw?.sides, 10) === 1 ? { sides: 1 } : {}),
    ...(PRINTING_POCKETS.includes(raw?.printings) ? { printings: raw.printings } : {}),
    ...object(raw),
    ...arrangements(raw?.arrangements),
    ...Object.fromEntries(['showEmpty', 'markComplete'].filter((flag) => typeof raw?.[flag] === 'boolean').map((flag) => [flag, raw[flag]])),
  };
}

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * Un réglage envoyé par-dessus celui qu'on a : ce que la demande tait reste, ce
 * qu'elle met à `null` revient à l'ordinaire. Une application qui ne connaît que
 * le format n'efface donc pas un rangement qu'elle ignore.
 */
export const mergeBinder = (saved, given) => (given === null
  ? normalizeBinder(null)
  : normalizeBinder({ ...saved, ...(isObject(given) ? given : {}) }));

/** Le classeur n d'une série, réglages compris. */
export function binderAtLevel(state, level = 1) {
  const own = level > 1 ? state?.binders?.[level] : null;
  const binder = normalizeBinder(own ?? state?.binder);
  if (level > 1) {
    // Au-delà du premier classeur, un tirage n'est rangé nulle part : une pochette par carte.
    delete binder.printings;
    // Deux classeurs jumeaux ne sont pas pour autant rangés au même endroit.
    if (!own) delete binder.place;
  }
  return binder;
}
