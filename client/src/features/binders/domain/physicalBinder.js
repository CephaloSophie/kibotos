/*
 * Le classeur tel qu'il est posé sur l'étagère. Le serveur contrôle ces
 * réglages (server/src/modules/binders/domain/physicalBinder.js) ; ici, ce
 * qu'on en propose et comment on le dit.
 */

/** Le classeur n d'une série : le sien, sinon semblable au premier. */
export function binderAtLevel(series, level = 1) {
  const own = level > 1 ? series?.binders?.[level] : null;
  const binder = { rows: 3, cols: 3, transparent: false, ...(own ?? series?.binder) };
  if (level > 1) {
    delete binder.printings;
    if (!own) delete binder.place;
  }
  return binder;
}

/** Ce qu'on envoie pour changer le classeur n : le premier et les suivants ne se rangent pas au même endroit. */
export const binderPatch = (level, patch) => (level > 1 ? { binders: { [level]: patch } } : { binder: patch });

/** Les nombres de feuilles des classeurs qu'on trouve dans le commerce. */
export const SHEET_COUNTS = [10, 20, 25, 40];

export const PAGE_COLORS = [
  { value: null, label: 'Auto' },
  { value: '#15161a', label: 'Noires' },
  { value: '#f2f1ec', label: 'Blanches' },
  { value: '#8b9099', label: 'Grises' },
  { value: '#1d3a6b', label: 'Bleues' },
  { value: '#7d1f28', label: 'Rouges' },
  { value: '#1f5a3c', label: 'Vertes' },
];

/** « 20 feuilles · 40 pages · 360 pochettes » : de quoi reconnaître son classeur à l'étiquette. */
export function capacityText({ sheets, rows, cols, sides }) {
  if (!sheets) return 'Autant de feuilles que la série en demande';
  const pages = sheets * 2;
  const pockets = (sides === 1 ? sheets : pages) * rows * cols;
  return `${sheets} feuille${sheets > 1 ? 's' : ''} · ${pages} pages · ${pockets} pochettes`;
}

/** « Page 3 », ou « Tome 2 · page 3 » quand la série tient en plusieurs classeurs. */
export function pageLabel(visible, volumes = 1, volumePages = 0) {
  if (!visible.length) return 'Page 1';
  const volume = volumes > 1 ? Math.floor((visible[0] - 1) / volumePages) + 1 : 0;
  const local = visible.map((page) => (volume ? page - (volume - 1) * volumePages : page));
  const range = local.length > 1 ? `ages ${local[0]} – ${local.at(-1)}` : `age ${local[0]}`;
  return volume ? `Tome ${volume} · p${range}` : `P${range}`;
}
