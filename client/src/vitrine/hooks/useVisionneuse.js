import { useCallback, useState } from 'react';

/**
 * Ce que le visiteur a sorti du classeur : une carte (`{ carte, depuis }`) ou
 * un classeur en plein écran (`{ theme }`, `{ capture }`), ou rien.
 */
export function useVisionneuse() {
  const [objet, setObjet] = useState(null);
  const fermer = useCallback(() => setObjet(null), []);
  const sortirCarte = useCallback((cle, el) => setObjet({ carte: cle, depuis: el.getBoundingClientRect() }), []);
  const pleinEcran = useCallback((quoi) => setObjet(quoi), []);
  return { objet, setObjet, fermer, sortirCarte, pleinEcran };
}
