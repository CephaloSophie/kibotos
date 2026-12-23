import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Plein écran : l'API du navigateur quand elle est disponible, sinon un
 * recouvrement plein cadre — le classeur doit pouvoir occuper l'écran.
 */
export function useImmersive() {
  const shellRef = useRef(null);
  const [immersive, setImmersive] = useState(false);

  const toggleImmersive = useCallback(async () => {
    const node = shellRef.current;
    if (!node) return;
    try {
      if (!document.fullscreenElement) {
        await node.requestFullscreen?.();
        setImmersive(true);
      } else {
        await document.exitFullscreen?.();
        setImmersive(false);
      }
    } catch {
      setImmersive((v) => !v);       // navigateur qui refuse : repli maison
    }
  }, []);

  useEffect(() => {
    const onChange = () => setImmersive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  /** Le repli maison n'a pas la touche Échap du navigateur. */
  const leaveFallback = useCallback(() => {
    if (!document.fullscreenElement) setImmersive(false);
  }, []);

  return { shellRef, immersive, toggleImmersive, leaveFallback };
}
