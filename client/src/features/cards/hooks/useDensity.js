import { useCallback, useState } from 'react';

/** Taille des cartes dans les grilles, retenue d'une page à l'autre. */
export function useDensity() {
  const [density, setDensity] = useState(() => localStorage.getItem('density') ?? 'confort');
  const change = useCallback((value) => {
    setDensity(value);
    localStorage.setItem('density', value);
  }, []);
  return [density, change];
}
