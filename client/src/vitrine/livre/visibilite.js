import { createContext, useContext, useRef } from 'react';

/** Ce qu'une page sait d'elle-même : est-elle sous les yeux, ou à un tour de page de l'être ? */
export const Visibilite = createContext({ visible: false, proche: false });

/** Vrai dès que la page a été proche une fois : ses images se chargent alors, et restent. */
export function usePresence() {
  const { visible, proche } = useContext(Visibilite);
  const vue = useRef(false);
  if (proche) vue.current = true;
  return { visible, charger: vue.current };
}
