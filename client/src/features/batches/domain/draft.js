/** Le booster d'une série qui n'en règle pas (BOOSTER_MAX côté serveur). */
export const DEFAULT_BOOSTER = { size: 50, countRepeats: false };

/** Quantité au plus d'une même carte dans un lot. */
const MAX_QUANTITY = 99;

export const boosterUnit = (booster) => (booster.countRepeats ? 'exemplaires' : 'cartes différentes');

/** Ce que pèse une série dans le lot : ses cartes différentes, ou ses exemplaires si une carte répétée compte. */
export const draftLoad = (lines, seriesId, countRepeats) => lines
  .filter((line) => String(line.card.seriesId) === String(seriesId))
  .reduce((sum, line) => sum + (countRepeats ? line.quantity : 1), 0);

/**
 * Le lot avec cette carte en plus, ou `null` si le booster de sa série est plein.
 *
 * La dernière carte saisie monte toujours en tête de liste — nouvelle ou
 * incrémentée : c'est elle qu'on veut vérifier d'un coup d'œil, juste sous le
 * champ de saisie, sans faire défiler.
 */
export function addToDraft(lines, card, booster) {
  const existing = lines.find((line) => line.card._id === card._id);
  const grows = !existing || booster.countRepeats;
  if (grows && draftLoad(lines, card.seriesId, booster.countRepeats) >= booster.size) return null;
  if (!existing) return [{ key: card._id, card, quantity: 1 }, ...lines];
  return [{ ...existing, quantity: existing.quantity + 1 }, ...lines.filter((line) => line !== existing)];
}

/** Le lot avec une nouvelle quantité pour cette ligne (moins d'un : retirée), ou `null` si le booster est plein. */
export function setDraftQuantity(lines, key, quantity, booster) {
  const line = lines.find((l) => l.key === key);
  if (!line || quantity < 1) return lines.filter((l) => l.key !== key);
  const grows = quantity > line.quantity;
  if (booster.countRepeats && grows && draftLoad(lines, line.card.seriesId, true) >= booster.size) return null;
  return lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QUANTITY, quantity) } : l));
}
