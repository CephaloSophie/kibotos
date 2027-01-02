import { useRef } from 'react';
import { angleDuGeste, finitSonTour, tourRelache } from './mouvement.js';

const INTERACTIF = 'input, textarea, select, button, a, label, summary, [data-sans-geste]';
// Une carte ou une capture se touche, mais la feuille peut aussi se saisir par là.
const aussiUnGeste = (el) => el.hasAttribute('data-geste');

/**
 * Tourner la page au doigt, ou à la souris : la feuille suit le geste.
 * Un geste plutôt vertical est laissé au défilement de la page.
 */
export function useGeste({ moteur, double, largeurPage, onDepart }) {
  const geste = useRef(null);
  const clicBloque = useRef(false);
  const { etatRef, max, animation, livre, montrer, jouer } = moteur;

  /** Quelle feuille le geste a saisie, ou `null` s'il ne tourne rien. */
  const saisir = (depart, dx) => {
    const avant = dx < 0;
    const etat = etatRef.current;
    if (avant ? etat >= max : etat <= 0) return null;
    if (double) {
      // On saisit la page qu'on tourne : celle de droite pour avancer, celle de gauche pour revenir.
      const cadre = livre.current.getBoundingClientRect();
      const reliure = cadre.left + cadre.width / 2;
      if (avant ? depart < reliure : depart > reliure) return null;
    }
    return { avant, i: avant ? etat : etat - 1, etat };
  };

  const onPointerDown = (e) => {
    // Un nouvel appui : le clic à venir est le sien, plus celui du geste d'avant.
    clicBloque.current = false;
    if (animation.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const interactif = e.target.closest(INTERACTIF);
    if (interactif && !aussiUnGeste(interactif)) return;
    geste.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, traces: [[e.timeStamp, e.clientX]], feuille: null };
  };

  const onPointerMove = (e) => {
    const g = geste.current;
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    if (!g.feuille) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      g.feuille = Math.abs(dx) < Math.abs(dy) * 1.2 ? null : saisir(g.x0, dx);
      if (!g.feuille) { geste.current = null; return; }
      animation.current = { manuel: true };
      try { livre.current.setPointerCapture(e.pointerId); } catch { /* le pointeur est déjà parti */ }
    }
    g.angle = angleDuGeste(g.feuille, dx, (double ? 1.25 : 0.85) * largeurPage);
    g.traces.push([e.timeStamp, e.clientX]);
    while (g.traces.length > 2 && e.timeStamp - g.traces[0][0] > 110) g.traces.shift();
    montrer([{ ...g.feuille, angle: g.angle }]);
  };

  const relacher = (fin, annule) => {
    const g = geste.current;
    geste.current = null;
    if (!g?.feuille) return;
    clicBloque.current = true;
    setTimeout(() => { clicBloque.current = false; }, 60);
    const { avant, etat } = g.feuille;
    const tourne = !annule && finitSonTour(g.feuille, g.angle, g.traces, fin);
    const cible = tourne ? etat + (avant ? 1 : -1) : etat;
    if (tourne) onDepart?.(cible);
    animation.current = null;
    jouer([tourRelache(g.feuille, g.angle, tourne === avant ? -180 : 0, performance.now())], cible);
  };

  // Le clic qui suit un geste ne doit rien activer.
  const onClickCapture = (e) => {
    if (clicBloque.current) { e.preventDefault(); e.stopPropagation(); }
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (e) => relacher(e.timeStamp, false),
    onPointerCancel: (e) => relacher(e.timeStamp, true),
    onClickCapture,
  };
}
