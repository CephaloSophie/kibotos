import { useLocation } from 'react-router-dom';

/**
 * Enveloppe des pages : remontée à chaque changement de CHEMIN, elle rejoue
 * l'animation d'entrée choisie par le modèle (motion.page, via base.css).
 *
 * La clé est le chemin seul, pas la recherche : les filtres, tris et pages
 * vivent dans l'URL (?page=2…) et ne doivent ni rejouer l'animation ni
 * remettre l'écran à zéro.
 */
export function RouteTransition({ children, className }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className={className ? `tpl-route ${className}` : 'tpl-route'}>
      {children}
    </div>
  );
}
