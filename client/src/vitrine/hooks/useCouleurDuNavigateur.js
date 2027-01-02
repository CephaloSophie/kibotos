import { useEffect } from 'react';

/** La barre du navigateur, sur téléphone, prend la couleur de la table. */
export function useCouleurDuNavigateur(couleur) {
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', couleur);
  }, [couleur]);
}
