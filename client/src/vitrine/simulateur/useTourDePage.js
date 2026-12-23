import { useCallback, useEffect, useRef, useState } from 'react';
import { PAGES } from '../demonstration/cartes.js';
import { DUREES } from './themes.js';

const CADENCE = 2600;
const PAGE_DEPART = 11;

/** La page affichée, et le tour en cours : seul toutes les 2,6 s, ou à la demande. */
export function useTourDePage({ theme, actif, reduit, pause, onTour }) {
  const [page, setPage] = useState(PAGE_DEPART);
  const [tour, setTour] = useState(null);
  const minuteur = useRef(null);
  const pageRef = useRef(page);
  pageRef.current = page;

  const tourner = useCallback((sens) => {
    const de = pageRef.current;
    const vers = ((de - 1 + sens + PAGES) % PAGES) + 1;
    clearTimeout(minuteur.current);
    if (reduit) { setTour(null); setPage(vers); onTour?.(); return; }
    setTour({ ancienne: de, sens, cle: Date.now() });
    setPage(vers);
    minuteur.current = setTimeout(() => setTour(null), DUREES[theme] + 60);
    onTour?.();
  }, [reduit, theme, onTour]);

  useEffect(() => () => clearTimeout(minuteur.current), []);
  useEffect(() => { setTour(null); }, [theme]);

  useEffect(() => {
    if (!actif || pause) return undefined;
    const id = setInterval(() => tourner(1), CADENCE);
    return () => clearInterval(id);
  }, [actif, pause, tourner]);

  return { page, tour, tourner };
}
