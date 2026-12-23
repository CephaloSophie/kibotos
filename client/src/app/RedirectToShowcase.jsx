import { useEffect } from 'react';
import { Spinner } from '../shared/ui/Spinner.jsx';

/*
 * Toujours /decouvrir, jamais « / » : en développement, Vite sert l'application
 * à « / » quelle que soit la session, et l'on tournerait en rond.
 */
export function RedirectToShowcase({ expired }) {
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const params = new URLSearchParams();
    const suite = `${pathname}${search}${hash}`;
    if (suite !== '/') params.set('suite', suite);
    if (expired) params.set('expiree', '1');
    const requete = params.toString();
    window.location.replace(`/decouvrir${requete ? `?${requete}` : ''}${requete ? '#entrer' : ''}`);
  }, [expired]);
  return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6" /></div>;
}
