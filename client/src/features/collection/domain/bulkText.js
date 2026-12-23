/** Une référence par ligne, ou séparées par une virgule. */
export const bulkLines = (text) => text.split(/[\n,;]+/).map((line) => line.trim()).filter(Boolean);

/** Combien d'exemplaires la saisie annonce : « 51 x5 », « 51 ×5 » ou « 51 5 » en valent cinq. */
export const bulkCopies = (lines) => lines.reduce((sum, line) => {
  const match = line.match(/[x×*]\s*(\d{1,3})\s*$|\s(\d{1,3})\s*$/i);
  return sum + Math.max(1, Number(match?.[1] ?? match?.[2] ?? 1) || 1);
}, 0);
