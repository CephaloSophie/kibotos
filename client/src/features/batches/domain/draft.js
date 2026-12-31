/** Le booster d'une série qui n'en règle pas (BOOSTER_MAX côté serveur). */
export const DEFAULT_BOOSTER = { size: 50, countRepeats: false };

/** Quantité au plus d'une même ligne dans un lot. */
const MAX_QUANTITY = 99;

export const boosterUnit = (booster) => (booster.countRepeats ? 'exemplaires' : 'cartes différentes');

/** Ce que pèse une série dans le lot : ses cartes différentes, ou ses exemplaires si une carte répétée compte. */
export function draftLoad(lines, seriesId, countRepeats) {
  const own = lines.filter((line) => String(line.card.seriesId) === String(seriesId));
  return countRepeats
    ? own.reduce((sum, line) => sum + line.quantity, 0)
    : new Set(own.map((line) => line.card._id)).size;
}

/** Le tirage par défaut, le premier de la carte, ne s'écrit pas : `version` reste `null`. */
const keyOf = (card, version) => (version ? `${card._id}|${version}` : card._id);

/**
 * Le lot avec cette carte en plus, ou `null` si le booster de sa série est plein.
 *
 * La dernière carte saisie monte toujours en tête de liste — nouvelle ou
 * incrémentée : c'est elle qu'on veut vérifier d'un coup d'œil, juste sous le
 * champ de saisie, sans faire défiler. Une saisie ne dit rien du tirage : elle
 * n'alourdit jamais une ligne déjà marquée « Reverse ».
 */
export function addToDraft(lines, card, booster) {
  const held = lines.some((line) => line.card._id === card._id);
  const grows = !held || booster.countRepeats;
  if (grows && draftLoad(lines, card.seriesId, booster.countRepeats) >= booster.size) return null;
  const existing = lines.find((line) => line.key === keyOf(card, null));
  if (!existing) return [{ key: keyOf(card, null), card, version: null, quantity: 1 }, ...lines];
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

/** Le lot où cette ligne est d'un autre tirage ; elle rejoint celle qui l'avait déjà, s'il y en a une. */
export function setDraftPrinting(lines, key, printing) {
  const line = lines.find((l) => l.key === key);
  if (!line) return lines;
  const version = printing === line.card.versions?.[0] ? null : printing;
  const next = keyOf(line.card, version);
  if (next === key) return lines;
  const twin = lines.find((l) => l.key === next);
  const quantity = Math.min(MAX_QUANTITY, line.quantity + (twin?.quantity ?? 0));
  return lines.filter((l) => l !== twin).map((l) => (l === line ? { ...line, key: next, version, quantity } : l));
}
