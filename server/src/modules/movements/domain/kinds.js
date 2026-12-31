/**
 * Mouvements de cartes : échange, don, vente, perte.
 *
 * Un mouvement dit ce qui **sort** de la collection et, pour un échange, ce
 * qui **entre** en retour. Il est daté automatiquement, garde une copie des
 * cartes concernées — pour rester lisible même si une carte disparaît du
 * catalogue — et reste annulable : annuler un mouvement remet la collection
 * dans l'état exact d'avant.
 */
export const KINDS = {
  trade: { label: 'Échange', needsIn: true },
  gift: { label: 'Don', needsIn: false },
  sale: { label: 'Vente', needsIn: false },
  loss: { label: 'Perte', needsIn: false },
};
