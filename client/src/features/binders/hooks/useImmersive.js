import { useCallback, useEffect, useRef, useState } from 'react';

/** Tourne l'écran quand le navigateur le permet (plein écran, Android) ; iOS refuse, et c'est sans gravité. */
const lockOrientation = async (orientation) => {
  try { await screen.orientation?.lock?.(orientation); return true; } catch { return false; }
};

/**
 * Plein écran : l'API du navigateur quand elle est disponible, sinon un
 * recouvrement plein cadre — le classeur doit pouvoir occuper l'écran.
 *
 * `lying` : le téléphone est couché. Le classeur s'ouvre alors de lui-même en
 * grand, et se referme quand on le redresse ; si on l'a fermé entre-temps, il
 * reste fermé.
 */
export function useImmersive({ lying }) {
  const shellRef = useRef(null);
  const opened = useRef(false);
  const [immersive, setImmersive] = useState(false);

  useEffect(() => {
    if (lying) { opened.current = true; setImmersive(true); } else if (opened.current && !document.fullscreenElement) {
      opened.current = false;
      setImmersive(false);
    }
  }, [lying]);

  const enter = useCallback(async () => {
    try { await shellRef.current?.requestFullscreen?.(); } catch { /* navigateur qui refuse : repli maison */ }
    setImmersive(true);
  }, []);

  const leave = useCallback(async () => {
    opened.current = false;
    try { screen.orientation?.unlock?.(); } catch { /* rien n'était verrouillé */ }
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    setImmersive(false);
  }, []);

  useEffect(() => {
    const onChange = () => { if (!document.fullscreenElement) setImmersive(opened.current); };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  /** Passe d'une page à deux, et retour, même téléphone verrouillé : comme une vidéo. */
  const rotate = useCallback(async () => {
    if (lying) {
      if (await lockOrientation('portrait')) return true;
      return false;
    }
    await enter();
    return lockOrientation('landscape');
  }, [lying, enter]);

  /** Le repli maison n'a pas la touche Échap du navigateur. */
  const leaveFallback = useCallback(() => { if (!document.fullscreenElement) setImmersive(false); }, []);

  return { shellRef, immersive, toggleImmersive: immersive ? leave : enter, leaveFallback, rotate };
}
