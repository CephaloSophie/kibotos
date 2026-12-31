/**
 * Les quatre façons dont une carte quitte la collection.
 *
 * L'échange est le seul qui fasse aussi entrer une carte ; la vente est la
 * seule qui porte un prix.
 */
export const MOVEMENT_KINDS = {
  trade: { label: 'Échange', verb: 'Échanger', needsIn: true, hasPrice: false },
  gift: { label: 'Don', verb: 'Donner', needsIn: false, hasPrice: false },
  sale: { label: 'Vente', verb: 'Vendre', needsIn: false, hasPrice: true },
  loss: { label: 'Perte', verb: 'Déclarer perdue', needsIn: false, hasPrice: false },
};

/** Prix de vente appliqué quand on ne le précise pas. */
export const DEFAULT_SALE_PRICE = 0.1;
