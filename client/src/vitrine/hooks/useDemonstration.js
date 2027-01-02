import { useCallback, useState } from 'react';
import { THEMES } from '../classeur/themes.js';

/** Le thème et la série que montre le téléphone de la démonstration. */
export function useDemonstration() {
  const [theme, setTheme] = useState(THEMES[0].id);
  const [serie, setSerie] = useState('delta');
  const choisirTheme = useCallback((id) => setTheme(id), []);
  return { theme, serie, choisirTheme, choisirSerie: setSerie };
}
