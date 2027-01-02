import { useCallback } from 'react';

const ANGLE = 13;

/**
 * Une carte s'incline vers le pointeur et sa brillance le suit. Écrit
 * directement dans le style : un mouvement de souris ne repasse pas par React.
 */
export function useInclinaison() {
  const onPointerMove = useCallback((e) => {
    if (e.pointerType === 'touch') return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${((0.5 - y) * ANGLE).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((x - 0.5) * ANGLE).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  }, []);
  const onPointerLeave = useCallback((e) => {
    for (const v of ['--rx', '--ry', '--mx', '--my']) e.currentTarget.style.removeProperty(v);
  }, []);
  return { onPointerMove, onPointerLeave };
}
