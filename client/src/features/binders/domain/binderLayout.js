/** Formats de pochettes courants, du plus répandu au plus large. */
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

export function readLayout(seriesId, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(storeKey(seriesId)) ?? 'null');
    if (raw && raw.rows && raw.cols) {
      return {
        rows: raw.rows,
        cols: raw.cols,
        spread: raw.spread === 2 ? 2 : 1,
        transparent: raw.transparent === true,
        showEmpty: raw.showEmpty === true,
        markComplete: raw.markComplete === true,
      };
    }
  } catch { /* préférence illisible : on repart du format par défaut */ }
  return fallback;
}
