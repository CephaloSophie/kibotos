import { useEffect, useState } from 'react';
import { mesurer } from '../classeur/mesurer.js';

const MOINS_DE_MOUVEMENT = '(prefers-reduced-motion: reduce)';

export const moinsDeMouvement = () => window.matchMedia?.(MOINS_DE_MOUVEMENT).matches ?? false;

/** La taille des pages et le réglage « moins de mouvement », tenus à jour. */
export function useFenetre() {
  const [dims, setDims] = useState(mesurer);
  const [reduit, setReduit] = useState(moinsDeMouvement);

  useEffect(() => {
    let attente = null;
    const surTaille = () => {
      cancelAnimationFrame(attente);
      attente = requestAnimationFrame(() => setDims(mesurer()));
    };
    window.addEventListener('resize', surTaille);
    const media = window.matchMedia?.(MOINS_DE_MOUVEMENT);
    const surMouvement = () => setReduit(media.matches);
    media?.addEventListener?.('change', surMouvement);
    return () => {
      window.removeEventListener('resize', surTaille);
      media?.removeEventListener?.('change', surMouvement);
    };
  }, []);

  return { dims, reduit };
}
