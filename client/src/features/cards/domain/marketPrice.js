/**
 * Majoration appliquée au prix source : `pc = p + (6 × p) / 10`.
 *
 * Le serveur stocke déjà la valeur majorée dans `priceEur` — c'est elle qui
 * sert partout. `basePriceEur` garde le prix d'origine, affiché seulement sur
 * la fiche d'une carte, à titre de référence.
 */
export const PRICE_MARKUP = 0.6;

export const marketPrice = (base) => (
  base === null || base === undefined || base === '' || !Number.isFinite(Number(base))
    ? null
    : Math.round((Number(base) * (1 + PRICE_MARKUP)) * 100) / 100
);
