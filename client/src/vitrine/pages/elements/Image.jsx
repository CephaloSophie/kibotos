import { usePresence } from '../../livre/visibilite.js';

/** Une image qui ne se charge qu'à l'approche de sa page. */
export function Image({ src, alt = '', ...props }) {
  const { charger } = usePresence();
  return <img {...props} src={charger ? src : undefined} alt={alt} decoding="async" draggable={false} />;
}
