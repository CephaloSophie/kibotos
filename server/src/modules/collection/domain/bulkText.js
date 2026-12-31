import { MAX_QTY } from './collectionFormat.js';

/** `001/103`, `001`, `DLR-001`, avec quantité facultative (`x5`, `×5`, ` 5`). */
export function parseBulkText(text) {
  // On numérote d'après les lignes réelles du texte : un rapport qui renvoie
  // « ligne 11 » doit désigner la onzième ligne de la zone de saisie.
  return String(text ?? '')
    .split('\n')
    .flatMap((row, i) => row.split(/[,;]/).map((raw) => ({ raw: raw.trim(), line: i + 1 })))
    .filter((l) => l.raw)
    .map(({ raw, line }) => {
      const m = raw.match(/^(.*?)(?:\s*[x×*]\s*(\d{1,3})|\s+(\d{1,3}))?$/i);
      const ref = (m?.[1] ?? raw).trim();
      const qty = Number(m?.[2] ?? m?.[3] ?? 1);
      return { ref, quantity: Math.max(1, Math.min(MAX_QTY, qty || 1)), line };
    })
    .filter((l) => l.ref);
}
