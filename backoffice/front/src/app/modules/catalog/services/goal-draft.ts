import type { Goal, GoalCard, GoalDraft, GoalKey } from '../models/goal.model';
import { cardsAt, positionsOf } from './card-positions';

export const GOAL_PLANS: readonly { key: GoalKey; name: string; hint: string }[] = [
  { key: 'principal', name: 'Set principal', hint: 'Les cartes jusqu\'au total imprimé, chacune une fois.' },
  { key: 'master', name: 'Master set', hint: 'Toutes les cartes, secrètes comprises, avec la reverse de celles qui en ont une.' },
  { key: 'ultra', name: 'Master ultra set', hint: 'Le master set, plus les tirages spéciaux et les cartes hors numérotation.' },
];

export const planOf = (key: GoalKey) => GOAL_PLANS.find((plan) => plan.key === key) ?? GOAL_PLANS[0]!;

/** Un brouillon par objectif possible, qu'il soit réglé ou non. */
export const draftsOf = (goals: readonly Goal[]): GoalDraft[] => GOAL_PLANS.map(({ key }) => {
  const goal = goals.find((g) => g.key === key);
  const versions = goal?.versions ?? null;
  return {
    key,
    on: !!goal,
    cards: goal?.cards ?? '',
    mode: versions === null ? 'one' : versions === '*' ? 'all' : 'some',
    versions: versions === null || versions === '*' ? [] : versions,
    note: goal?.note ?? '',
  };
});

const versionsAsked = ({ mode, versions }: GoalDraft): Goal['versions'] => {
  if (mode === 'all') return '*';
  return mode === 'some' && versions.length ? versions : null;
};

/** Ce qui part au serveur : les objectifs activés, et eux seuls. */
export const goalsOf = (drafts: readonly GoalDraft[]): Goal[] => drafts.filter((d) => d.on)
  .map((d) => ({ key: d.key, cards: d.cards, versions: versionsAsked(d), note: d.note.trim() || null }));

/** Tous les tirages rencontrés dans la série, le plus courant d'abord. */
export const printingsOf = (cards: readonly GoalCard[]): string[] => [...new Set(cards.flatMap((c) => c.versions))];

/**
 * Combien de cartes, et combien d'exemplaires différents à réunir. Le serveur
 * refait ce compte à l'enregistrement (series/domain/goals.js) : ici, il
 * s'affiche pendant qu'on règle. `null` : le texte des positions ne se lit pas.
 */
export function draftCount(draft: GoalDraft, cards: readonly GoalCard[]): { cards: number; total: number } | null {
  const chosen = cardsAt(cards, draft.cards);
  if (!chosen) return null;
  const asked = versionsAsked(draft);
  const pieces = (card: GoalCard): number => {
    const own = new Set(card.versions);
    if (asked === null) return 1;
    return Math.max(1, asked === '*' ? own.size : asked.filter((v) => own.has(v)).length);
  };
  return { cards: chosen.length, total: chosen.reduce((sum, card) => sum + pieces(card), 0) };
}

/** « 012/103 » → [12, 103] ; `null` pour une carte hors numérotation. */
const numbering = (card: GoalCard): [number, number] | null => {
  const [, number, total] = card.number.match(/^(\d{1,4})\/(\d{1,4})$/) ?? [];
  return number && total ? [Number(number), Number(total)] : null;
};

const numberedCards = (cards: readonly GoalCard[], printed: number): GoalCard[] => cards.filter((c) => numbering(c)?.[1] === printed);

/** Les cartes numérotées jusqu'au total imprimé sur la série. */
export const printedCards = (cards: readonly GoalCard[], printed: number): GoalCard[] => numberedCards(cards, printed)
  .filter((c) => (numbering(c)?.[0] ?? Infinity) <= printed);

/**
 * Les trois objectifs tels que les collectionneurs les entendent d'habitude, à
 * relire avant d'enregistrer. Un master ultra set qui ne demanderait rien de
 * plus que le master set n'est pas proposé.
 */
export function suggestGoals(cards: readonly GoalCard[], printed: number): GoalDraft[] {
  const printings = printingsOf(cards);
  const reverse = printings.find((v) => /^reverse$/i.test(v));
  const numbered = numberedCards(cards, printed);
  const main = printedCards(cards, printed);
  const everything = numbered.length ? numbered : cards;
  const usual: Goal[] = [
    { key: 'principal', cards: positionsOf(main.length ? main : cards, cards), versions: null, note: null },
    { key: 'master', cards: positionsOf(everything, cards), versions: reverse ? [printings[0]!, reverse] : null, note: null },
    { key: 'ultra', cards: '*', versions: printings.length > 1 ? '*' : null, note: null },
  ];
  const drafts = draftsOf(usual);
  const [, master, ultra] = drafts.map((d) => draftCount(d, cards)?.total);
  return master === ultra ? drafts.map((d) => (d.key === 'ultra' ? { ...d, on: false } : d)) : drafts;
}
