import { useEffect } from 'react';

/** La molette tourne la page : un geste, une page, même quand le pavé tactile prolonge son élan. */
export function useMolette(livre, actif = true) {
  useEffect(() => {
    if (!actif) return undefined;
    let cumul = 0;
    let bloque = false;
    let relache = null;
    let fin = 0;
    const surMolette = (e) => {
      if (e.ctrlKey) return;
      const defile = e.target.closest?.('.face__page');
      if (defile && defile.scrollHeight > defile.clientHeight + 2) {
        const bas = defile.scrollTop + defile.clientHeight >= defile.scrollHeight - 2;
        const haut = defile.scrollTop <= 0;
        if ((e.deltaY > 0 && !bas) || (e.deltaY < 0 && !haut)) return;
      }
      if (e.target.closest?.('.menu-pages__liste')) return;
      e.preventDefault();
      const maintenant = performance.now();
      clearTimeout(relache);
      relache = setTimeout(() => { if (performance.now() >= fin) { bloque = false; cumul = 0; } }, 240);
      if (bloque) return;
      const unite = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      cumul += (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unite;
      if (Math.abs(cumul) < 40) return;
      if (cumul > 0) livre.current?.suivant(); else livre.current?.precedent();
      cumul = 0;
      bloque = true;
      fin = maintenant + 650;
      relache = setTimeout(() => { bloque = false; }, 650);
    };
    window.addEventListener('wheel', surMolette, { passive: false });
    return () => { window.removeEventListener('wheel', surMolette); clearTimeout(relache); };
  }, [livre, actif]);
}
