import { useCallback, useRef, useState } from 'react';
import { THEMES_SIM } from '../simulateur/themes.js';
import { moinsDeMouvement } from './useFenetre.js';

const PAGES_PAR_THEME = 4;

const themeSuivant = (id) => THEMES_SIM[(THEMES_SIM.findIndex((th) => th.id === id) + 1) % THEMES_SIM.length].id;

/** Le thème de la démonstration : il change seul toutes les quatre pages, tant qu'on n'en a pas choisi un. */
export function useThemeDemonstration() {
  const [theme, setTheme] = useState('mer');
  const [choisi, setChoisi] = useState(false);
  const [pause, setPause] = useState(moinsDeMouvement);
  const tours = useRef(0);

  const onTour = useCallback(() => {
    tours.current += 1;
    if (!choisi && tours.current % PAGES_PAR_THEME === 0) setTheme(themeSuivant);
  }, [choisi]);

  const choisir = useCallback((id) => {
    setTheme(id);
    setChoisi(true);
    tours.current = 0;
  }, []);

  return { theme, choisir, pause, basculerPause: () => setPause((p) => !p), onTour };
}
