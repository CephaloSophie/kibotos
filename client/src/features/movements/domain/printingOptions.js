/** Les tirages qu'on détient de cette carte, avec leur nombre : ceux qu'on peut céder. */
export function heldPrintings(card) {
  const versions = card?.versions ?? [];
  const held = (name) => (card.copies ?? []).filter((copy) => (copy.version ?? versions[0]) === name).length;
  return versions.map((name) => ({ name, held: held(name) })).filter((printing) => printing.held);
}

/** Les tirages qu'une carte reçue peut avoir, le premier (la carte ordinaire) d'abord. */
export const possiblePrintings = (card) => (card?.versions ?? []).map((name) => ({ name }));

/** Combien d'exemplaires on peut céder : tous, ou ceux du tirage choisi. */
export const cedable = (card, printing) => (printing
  ? heldPrintings(card).find(({ name }) => name === printing)?.held ?? 0
  : card?.quantity ?? 1);
