import { useEffect, useState } from 'react';

function exitDuration() {
  if (typeof window === 'undefined') return 0;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--tpl-exit-duration').trim();
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return raw.endsWith('ms') ? n : raw.endsWith('s') ? n * 1000 : n;
}

/**
 * Garde une fenêtre montée le temps de son animation de sortie.
 *
 * `const { mounted, state } = usePresence(open)` : rendre tant que `mounted`,
 * et poser `data-state={state}` (« open » ou « closing ») sur `.tpl-overlay`.
 * La durée est lue dans --tpl-exit-duration ; nulle si le système demande
 * moins de mouvement.
 */
export function usePresence(open) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return undefined;
    }
    if (!mounted) return undefined;
    const ms = exitDuration();
    if (!ms) {
      setMounted(false);
      return undefined;
    }
    const timer = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(timer);
    // `mounted` est lu, pas suivi : seule l'ouverture déclenche l'effet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return { mounted: open || mounted, state: open ? 'open' : 'closing' };
}
