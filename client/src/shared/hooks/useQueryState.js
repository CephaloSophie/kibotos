import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

const NUMERIC = new Set(['page', 'limit']);

/**
 * État de requête synchronisé avec l'URL : les filtres, le tri et la page
 * sont partageables et survivent au rafraîchissement.
 *
 * Les écrans écrivent leurs réglages par défaut en ligne : l'objet change à
 * chaque rendu, sa forme JSON non. C'est elle qui sert de dépendance.
 */
export function useQueryState(defaults = {}) {
  const [params, setParams] = useSearchParams();
  const defaultsKey = JSON.stringify(defaults);

  const query = useMemo(() => {
    const out = JSON.parse(defaultsKey);
    for (const [key, value] of params.entries()) out[key] = NUMERIC.has(key) ? Number(value) : value;
    return out;
  }, [params, defaultsKey]);

  const update = useCallback((patch) => {
    const initial = JSON.parse(defaultsKey);
    setParams(() => {
      // L'adresse elle-même, pas l'état de React : deux réglages à la suite s'effaceraient l'un l'autre.
      const next = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === null || value === '' || value === initial[key]) next.delete(key);
        else next.set(key, String(value));
      }
      if (!('page' in patch)) next.delete('page');
      return next;
    }, { replace: true });
  }, [setParams, defaultsKey]);

  return [query, update];
}
