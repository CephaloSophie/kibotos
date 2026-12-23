import { useCallback, useEffect, useRef } from 'react';

const TYPING = ['INPUT', 'TEXTAREA', 'SELECT'];

/** Au clavier : flèches pour feuilleter, Échap pour sortir du plein écran maison. */
export function useBinderKeys({ next, previous, onEscape, paused }) {
  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.target instanceof HTMLElement && TYPING.includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); previous(); }
      if (e.key === 'Escape') onEscape();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, previous, onEscape, paused]);
}

/**
 * Balayage du doigt : sur téléphone, c'est le geste naturel pour tourner une
 * page. On ne retient que les gestes franchement horizontaux, sinon on
 * empêcherait de faire défiler l'écran.
 */
export function useSwipe({ next, previous }) {
  const start = useRef(null);

  const onTouchStart = useCallback((e) => {
    const t = e.touches?.[0];
    start.current = t ? { x: t.clientX, y: t.clientY } : null;
  }, []);

  const onTouchEnd = useCallback((e) => {
    const from = start.current;
    const t = e.changedTouches?.[0];
    start.current = null;
    if (!from || !t) return;
    const dx = t.clientX - from.x;
    const dy = t.clientY - from.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    if (dx < 0) next();
    else previous();
  }, [next, previous]);

  return { onTouchStart, onTouchEnd };
}
