/*
 * Les trois listes du carnet d'échange : quelles cartes, et le nombre qui compte.
 * `card` : { qty, held, wanted, printings, spare, spares }, tel que
 * `/tradebook/cards` le donne.
 *
 * Ce fichier ne dépend de rien : l'application mobile l'embarque aussi (mobile/app/src/parties/regles.js).
 */
const shortPrinting = (version) => version.split(' (')[0];

/** « Standard ×2 », « Reverse ×1 » ; rien quand la carte n'a que des standards : le nombre suffit. */
export function printingCounts(counts) {
  const names = Object.keys(counts || {});
  if (names.length === 1 && shortPrinting(names[0]) === 'Standard') return [];
  return names.map((version) => `${shortPrinting(version)} ×${counts[version]}`);
}

export const TRADE_TABS = [
  {
    key: 'cherche', label: 'Je cherche', unit: 'carte', goal: 'à trouver', empty: 'Rien à chercher ici : tout y est.',
    keeps: (card) => card.wanted > 0, amount: (card) => card.wanted, printings: (card) => (card.printings || []).map(shortPrinting),
  },
  {
    key: 'echange', label: 'J’échange', unit: 'exemplaire', goal: 'à échanger', empty: 'Rien en trop ici : chaque carte a sa place dans vos classeurs.',
    keeps: (card) => card.spare > 0, amount: (card) => card.spare, printings: (card) => printingCounts(card.spares),
  },
  {
    key: 'tout', label: 'Tout', unit: 'exemplaire', goal: '', empty: 'Aucune carte.',
    keeps: () => true, amount: (card) => card.qty, printings: (card) => printingCounts(card.held),
  },
];

/**
 * La liste à envoyer ou à imprimer : par série, les numéros seulement — ce
 * qu'un collectionneur attend. `groups` : [{ title, cards }].
 */
export function tradeListLines(tab, groups) {
  return groups.map(({ title, cards }) => ({
    title,
    numbers: [...cards].sort((a, b) => a.index - b.index).map((card) => {
      const printings = tab.printings(card);
      const amount = tab.amount(card);
      const number = String(card.number).split('/')[0];
      if (printings.length) return `${number} ${printings.join(' + ')}`;
      return amount > 1 ? `${number} ×${amount}` : number;
    }).join(', '),
  }));
}
