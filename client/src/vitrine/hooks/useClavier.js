import { useEffect } from 'react';

/** Le clavier : flèches, Page suivante / précédente, Début, Fin. */
export function useClavier(livre, max, actif = true) {
  useEffect(() => {
    if (!actif) return undefined;
    const surTouche = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const cible = e.target;
      if (cible.closest?.('input, textarea, select, [contenteditable="true"], .menu-pages')) return;
      const bouton = cible.closest?.('button, a');
      if ((e.key === ' ' || e.key === 'Enter') && bouton) return;
      const avant = ['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key);
      const arriere = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key);
      if (avant) { e.preventDefault(); livre.current?.suivant(); }
      else if (arriere) { e.preventDefault(); livre.current?.precedent(); }
      else if (e.key === 'Home') { e.preventDefault(); livre.current?.aller(0); }
      else if (e.key === 'End') { e.preventDefault(); livre.current?.aller(max); }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [livre, max, actif]);
}
