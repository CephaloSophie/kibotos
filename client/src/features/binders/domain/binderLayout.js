/** Formats de pochettes courants, du plus répandu au plus large ; « Mon classeur » en règle d'autres, jusqu'à 6 × 6. */
export const BINDER_FORMATS = [
  { rows: 3, cols: 3, label: '3 × 3', hint: '9 cartes — le classique' },
  { rows: 4, cols: 3, label: '4 × 3', hint: '12 cartes' },
  { rows: 4, cols: 4, label: '4 × 4', hint: '16 cartes' },
  { rows: 3, cols: 5, label: '3 × 5', hint: '15 cartes' },
  { rows: 4, cols: 5, label: '4 × 5', hint: '20 cartes' },
  { rows: 2, cols: 2, label: '2 × 2', hint: '4 cartes' },
  { rows: 2, cols: 3, label: '2 × 3', hint: '6 cartes' },
];

export const storeKey = (seriesId) => `binder:${seriesId}`;

/** Ouvert sur la table, un classeur montre deux pages ; un petit écran n'en garde qu'une de lui-même. */
const VIEW = { spread: 2, showEmpty: false, markComplete: false };

/** La façon de regarder ce classeur sur cet écran : une ou deux pages, et les repères. */
export function readView(seriesId) {
  try {
    const raw = JSON.parse(localStorage.getItem(storeKey(seriesId)) ?? 'null') ?? {};
    return { spread: raw.spread === 1 ? 1 : 2, showEmpty: raw.showEmpty === true, markComplete: raw.markComplete === true };
  } catch {
    return VIEW; // préférence illisible : l'affichage ordinaire
  }
}

/** Avant la 2.9.0, le format ne vivait que dans ce navigateur : on le confie une fois au compte. */
export function legacyFormat(seriesId) {
  try {
    const { rows, cols, transparent } = JSON.parse(localStorage.getItem(storeKey(seriesId)) ?? 'null') ?? {};
    return rows && cols && (rows !== 3 || cols !== 3 || transparent) ? { rows, cols, transparent: transparent === true } : null;
  } catch {
    return null;
  }
}
