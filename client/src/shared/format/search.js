/*
 * Retrouver une carte à une table d'échange : « 12 » est un numéro, « gira 7 »
 * un nom et un numéro, « 12/103 » les deux ensemble.
 *
 * Ce fichier ne dépend de rien : l'application mobile l'embarque aussi (mobile/app/src/parties/regles.js).
 */
const withoutZeros = (text) => text.replace(/^0+(?=.)/, '');

/** Sans accent ni majuscule. */
export const plainText = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const searchWords = (text) => plainText(text).split(/\s+/).filter(Boolean);

/** `text` : le nom de la carte et celui de sa série, passés une fois pour toutes par `plainText`. */
export function matchesWords(number, text, words) {
  const printed = plainText(number);
  return words.every((word) => {
    if (/^\d+$/.test(word)) return withoutZeros(printed.split('/')[0]) === withoutZeros(word);
    if (word.indexOf('/') > 0) return withoutZeros(printed).indexOf(withoutZeros(word)) === 0;
    return text.indexOf(word) >= 0 || printed.indexOf(word) === 0;
  });
}
