import { normalize } from '../../../core/text.js';

const texts = (value) => (Array.isArray(value) ? value.map(String).slice(0, 20) : []);
const lastOnes = (value, count) => (Array.isArray(value) ? value.slice(-count) : []);

/**
 * Ce qu'un classeur importé ajoute à la collection.
 *
 * - `merge` amène chaque carte **au moins** à la quantité du classeur :
 *   recharger deux fois le même fichier ne double rien ;
 * - `add` ajoute les exemplaires du classeur à ceux déjà détenus.
 *
 * @param quantityOf  (cardId) → ce que le compte en possède déjà
 */
export function binderEntries(fileCards, { cards, quantityOf, mode, setNumber }) {
  const byIndex = new Map(cards.map((card) => [card.index, card]));
  const byNumber = new Map(cards.map((card) => [normalize(card.number), card]));
  const entries = [];
  const unknown = [];

  for (const asked of fileCards) {
    const card = (Number.isInteger(asked.index) ? byIndex.get(asked.index) : null) ?? byNumber.get(normalize(asked.ref ?? ''));
    if (!card) { unknown.push(asked.ref ?? `n° ${asked.index}`); continue; }
    const quantity = mode === 'add' ? asked.quantity : Math.max(0, asked.quantity - quantityOf(card._id));
    if (!quantity) continue;
    entries.push({
      ref: card.number,
      setNumber,
      quantity,
      // Les dates les plus récentes du classeur vont aux exemplaires qu'on ajoute.
      acquiredAt: lastOnes(asked.acquiredAt, quantity),
      notes: lastOnes(asked.notes, quantity),
      versions: lastOnes(asked.versions, quantity),
      tags: texts(asked.tags),
      favorites: texts(asked.favorites),
    });
  }
  return { entries, unknown };
}
