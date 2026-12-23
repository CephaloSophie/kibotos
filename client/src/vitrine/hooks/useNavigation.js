import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ecrireAdresse, pageDepuisAdresse } from '../classeur/adresse.js';
import { etatDe, pagesVues } from '../classeur/ordre.js';
import { TEXTES } from '../textes/index.js';

/**
 * Où en est le classeur : son état, les pages vues, et comment aller à l'une
 * d'elles. L'adresse suit la page affichée, et une ancre tapée l'ouvre.
 */
export function useNavigation({ livre, mode, langue }) {
  const [premiere] = useState(pageDepuisAdresse);
  const [etat, setEtat] = useState(() => etatDe(premiere, mode));
  const [vues, setVues] = useState(() => pagesVues(etatDe(premiere, mode), mode));
  const [enTour, setEnTour] = useState(false);
  const [aTourne, setATourne] = useState(premiere !== 'couverture');
  const [annonce, setAnnonce] = useState('');
  // Compte les demandes de curseur dans le premier champ de la page 0.
  const [focusEntrer, setFocusEntrer] = useState(0);
  const focusEnAttente = useRef(premiere === 'p0' && window.location.hash === '#entrer');

  // Passer d'une à deux pages (ou l'inverse) garde la page lue : le classeur se rouvre là.
  const modePrecedent = useRef(mode);
  useLayoutEffect(() => {
    if (modePrecedent.current === mode) return;
    modePrecedent.current = mode;
    const e = etatDe(vues[0], mode);
    setEtat(e);
    setVues(pagesVues(e, mode));
  }, [mode, vues]);

  const onDepart = useCallback((cible) => {
    setEtat(cible);
    setEnTour(true);
    setATourne(true);
  }, []);

  const onFin = useCallback((e) => {
    const pages = pagesVues(e, mode);
    setEtat(e);
    setVues(pages);
    setEnTour(false);
    const t = TEXTES[langue];
    setAnnonce(t.nav.annonce(pages.map((id) => t.pages[id]).join(' · ')));
    ecrireAdresse(pages[0]);
    if (focusEnAttente.current && pages.includes('p0')) {
      focusEnAttente.current = false;
      setFocusEntrer((x) => x + 1);
    }
  }, [mode, langue]);

  const allerA = useCallback((id, { focus = false } = {}) => {
    const cible = etatDe(id, mode);
    if (livre.current?.etat() !== cible) {
      if (focus) focusEnAttente.current = true;
      livre.current?.aller(cible);
    } else if (focus) {
      focusEnAttente.current = false;
      setFocusEntrer((x) => x + 1);
    }
  }, [livre, mode]);

  useEffect(() => {
    const surAncre = () => livre.current?.aller(etatDe(pageDepuisAdresse(), mode));
    window.addEventListener('hashchange', surAncre);
    return () => window.removeEventListener('hashchange', surAncre);
  }, [livre, mode]);

  return { etat, vues, enTour, aTourne, annonce, focusEntrer, onDepart, onFin, allerA };
}
