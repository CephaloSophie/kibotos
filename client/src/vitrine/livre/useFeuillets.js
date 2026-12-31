import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { avancer, borne, toursVers } from './mouvement.js';
import { poserAngle, poserAPlat, poserDecalage, poserOmbre, poserProfondeurs } from './scene.js';

/**
 * Le moteur du classeur. `etat` = le nombre de feuillets tournés ; il ne change
 * qu'une fois la page posée. Pendant l'animation, une boucle écrit les angles
 * directement dans la page (`scene.js`).
 *
 * Une demande faite pendant un tour est gardée, et jouée dès que la page est
 * à plat.
 */
export function useFeuillets({ feuillets, double, etatInitial, largeurPage, hauteurPage, reduit, onDepart, onFin }) {
  const n = feuillets.length;
  const max = double ? n : n - 1;
  const [etat, setEtat] = useState(() => borne(etatInitial, 0, max));
  const etatRef = useRef(etat);
  const feuilles = useRef([]);
  const livre = useRef(null);
  const ombre = useRef(null);
  const anneaux = useRef(null);
  const animation = useRef(null);
  const demande = useRef(null);
  const relancer = useRef(null);

  const cadre = useMemo(() => ({ pw: largeurPage, double, n }), [largeurPage, double, n]);
  const cadreRef = useRef(cadre);
  cadreRef.current = cadre;

  /** Montre des feuillets en l'air, chacun à son angle. */
  const montrer = useCallback((tours) => {
    for (const tour of tours) poserAngle(feuilles.current[tour.i], tour.angle, cadreRef.current);
    poserProfondeurs(feuilles.current, tours);
    poserOmbre(ombre.current, tours, cadreRef.current.pw);
    poserDecalage({ livre: livre.current, anneaux: anneaux.current }, tours, etatRef.current, cadreRef.current);
  }, []);

  const poser = useCallback((e) => {
    poserAPlat(feuilles.current, e, cadreRef.current);
    poserOmbre(ombre.current, [], cadreRef.current.pw);
    poserDecalage({ livre: livre.current, anneaux: anneaux.current }, [], e, cadreRef.current);
  }, []);

  const valider = useCallback((cible) => {
    if (animation.current?.image) cancelAnimationFrame(animation.current.image);
    animation.current = null;
    etatRef.current = cible;
    poser(cible);
    setEtat(cible);
    onFin?.(cible);
    const suite = demande.current;
    demande.current = null;
    if (suite !== null && suite !== cible) requestAnimationFrame(() => relancer.current(suite));
  }, [poser, onFin]);

  /** Joue des tours de page jusqu'au bout, puis pose le classeur à `cible`. */
  const jouer = useCallback((tours, cible) => {
    const pas = (instant) => {
      const encore = avancer(tours, instant);
      montrer(tours);
      if (encore) animation.current.image = requestAnimationFrame(pas);
      else valider(cible);
    };
    animation.current = { image: requestAnimationFrame(pas) };
  }, [montrer, valider]);

  const aller = useCallback((voulu) => {
    const cible = borne(voulu, 0, max);
    if (animation.current) { demande.current = cible; return; }
    if (cible === etatRef.current) return;
    onDepart?.(cible);
    if (reduit) {
      const el = livre.current;
      el?.classList.remove('livre--fondu');
      void el?.offsetWidth;
      el?.classList.add('livre--fondu');
      valider(cible);
      return;
    }
    jouer(toursVers(etatRef.current, cible, feuillets, performance.now()), cible);
  }, [max, reduit, feuillets, onDepart, valider, jouer]);
  relancer.current = aller;

  useLayoutEffect(() => { poser(etatRef.current); }, [poser, cadre, hauteurPage]);
  useEffect(() => () => { if (animation.current?.image) cancelAnimationFrame(animation.current.image); }, []);

  return { etat, etatRef, max, aller, jouer, montrer, animation, demande, relancer, feuilles, livre, ombre, anneaux };
}
