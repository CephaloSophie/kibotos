import { matchesWords, searchWords } from '../../../shared/format/search.js';

export const TRADE_SORTS = [
  { key: 'classeur', label: 'Par classeur' },
  { key: 'valeur', label: 'Par valeur' },
  { key: 'nom', label: 'Par nom' },
];

const COMPARE = {
  valeur: (a, b) => b.price - a.price,
  nom: (a, b) => a.name.localeCompare(b.name, 'fr') || a.index - b.index,
};

/** Les cartes d'un onglet, d'un classeur et d'une recherche, dans l'ordre choisi. */
export function tradeView(book, tab, { seriesId, search, sort }) {
  const words = searchWords(search);
  const cards = book.filter((series) => !seriesId || series.id === seriesId).flatMap((series) => series.cards)
    .filter((card) => tab.keeps(card) && (!words.length || matchesWords(card.number, card.text, words)));
  return COMPARE[sort] ? cards.sort(COMPARE[sort]) : cards;
}

/** Les mêmes cartes, réunies par classeur, dans l'ordre où ils arrivent. */
export function bySeries(cards) {
  const groups = new Map();
  for (const card of cards) {
    if (!groups.has(card.series)) groups.set(card.series, []);
    groups.get(card.series).push(card);
  }
  return [...groups].map(([series, list]) => ({ series, cards: list }));
}

export const totals = (cards, tab) => cards.reduce((sum, card) => {
  const amount = tab.amount(card);
  return { copies: sum.copies + amount, value: sum.value + amount * card.price };
}, { copies: 0, value: 0 });

/** « Règne Delta (DLR fr) » : le titre d'une liste qui part chez quelqu'un d'autre. */
export const publicTitle = ({ name, code, language }) => `${name}${code ? ` (${[code, language].filter(Boolean).join(' ')})` : ''}`;
