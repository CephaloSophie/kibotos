/**
 * Majoration appliquée au prix source pour obtenir la valeur retenue.
 *
 *   pc = p + (6 × p) / 10
 *
 * `p` est le prix relevé à la source (catalogue, scraping, saisie), `pc` la
 * valeur affichée et utilisée pour **toutes** les valorisations : carte, série,
 * collection, lots, doublons, inventaire.
 *
 * Le prix source est conservé dans `basePriceEur` : la majoration n'est donc
 * jamais appliquée deux fois, et un export rend bien le prix d'origine.
 */
export const PRICE_MARKUP = 6 / 10;

export function marketPrice(base) {
  if (base === null || base === undefined || base === '') return null;
  const p = Number(base);
  if (!Number.isFinite(p)) return null;
  return Math.round((p + (6 * p) / 10) * 100) / 100;
}
