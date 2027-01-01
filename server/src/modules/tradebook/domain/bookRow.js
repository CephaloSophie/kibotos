import { arrangedFor, planPockets, pocketEntries } from '../../binders/domain/pocketPlan.js';
import { pocketPrintings } from '../../binders/domain/pocketPrintings.js';
import { countPrintings } from '../../collection/domain/printings.js';
import { tradeNeeds } from './tradeNeeds.js';

/**
 * Le relevé d'une carte, en liste plutôt qu'en objet : cinq cents classeurs
 * font cent mille cartes, et un salon n'a souvent que le réseau d'un téléphone.
 * Les zéros de la fin ne voyagent pas.
 */
export const BOOK_COLUMNS = ['index', 'number', 'name', 'image', 'priceEur', 'pocket', 'quantity', 'held', 'wanted', 'printings', 'spare', 'spares'];

const orNothing = (value) => (value && Object.keys(value).length ? value : 0);

function trimmed(row) {
  let end = row.length;
  while (end && !row[end - 1]) end -= 1;
  return row.slice(0, end);
}

/** Les tirages détenus, dans l'ordre de la carte ; vide si elle n'en a qu'un. */
function heldPrintings(copies, versions) {
  if (!(versions?.length > 1)) return {};
  const counts = countPrintings(copies, versions);
  return Object.fromEntries(versions.filter((version) => counts[version]).map((version) => [version, counts[version]]));
}

/** La pochette de chaque carte dans le premier classeur, à partir de 1 ; 0 : l'objectif ne la demande pas. */
function pocketOfCards(cards, { goal, binder }) {
  const entries = pocketEntries(cards, binder.printings, (card) => pocketPrintings(card, goal));
  const plan = planPockets(entries, arrangedFor(binder, goal));
  const pocketOf = new Map();
  plan.pockets.forEach((entry, pocket) => {
    const card = entry >= 0 ? cards[entries[entry].at] : null;
    if (card && !pocketOf.has(card.index)) pocketOf.set(card.index, pocket + 1);
  });
  return { pocketOf, volumePages: plan.volumePages, volumes: plan.volumes };
}

/**
 * Une série entière, telle que le carnet d'échange et le scan « Vérifier » la
 * lisent : ce qu'on a, ce qu'on cherche, ce qu'on peut céder, et où c'est rangé.
 *
 * @param cards   toutes les cartes de la série, dans l'ordre
 * @param copiesOf (card) → `{ quantity, copies }`, ou undefined
 */
export function bookRows(cards, { goal, runs, binder, copiesOf, imageOf }) {
  const askedOf = (card) => (goal ? card.goals?.find((g) => g.k === goal) : {});
  const { pocketOf, volumePages, volumes } = pocketOfCards(cards.filter(askedOf), { goal, binder });
  const rows = cards.map((card) => {
    const item = copiesOf(card);
    const quantity = item?.quantity ?? 0;
    const held = heldPrintings(item?.copies, card.versions);
    const asked = askedOf(card);
    const needs = tradeNeeds({ quantity, held, runs, asked: asked?.v ?? [], inGoal: Boolean(asked) });
    return trimmed([
      card.index, card.number ?? String(card.index), card.name, imageOf(card), card.priceEur ?? 0, pocketOf.get(card.index) ?? 0,
      quantity, orNothing(held), needs.wanted, orNothing(needs.printings), needs.spare, orNothing(needs.spares),
    ]);
  });
  return { rows, volumePages, volumes };
}
