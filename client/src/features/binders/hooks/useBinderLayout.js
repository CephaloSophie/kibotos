import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useSeriesMutations } from '../../series/seriesMutations.js';
import { legacyFormat, readView, storeKey } from '../domain/binderLayout.js';
import { binderAtLevel, binderPatch } from '../domain/physicalBinder.js';

/**
 * Le classeur affiché : l'objet lui-même (format, feuilles, couleur…), réglé
 * sur le compte et donc le même sur le téléphone, et la façon de le regarder
 * (une ou deux pages, repères), propre à ce navigateur.
 */
export function useBinderLayout(series, level) {
  const toast = useToast();
  const seriesId = series?._id;
  const { updateSeries } = useSeriesMutations();
  const [view, setView] = useState(() => readView(seriesId));
  // Ce qu'on vient de régler s'affiche sans attendre ; la série relue le confirme.
  const [pending, setPending] = useState(null);

  const [legacy] = useState(() => (series?.binder ? null : legacyFormat(seriesId)));

  useEffect(() => {
    try { localStorage.setItem(storeKey(seriesId), JSON.stringify(view)); } catch { /* stockage refusé */ }
  }, [seriesId, view]);
  useEffect(() => { setPending(null); }, [series?.binder, series?.binders, level]);

  const changeView = useCallback((patch) => setView((current) => ({ ...current, ...patch })), []);

  const { mutate } = updateSeries;
  const changeBinder = useCallback((patch) => {
    setPending((current) => ({ ...current, ...patch }));
    mutate({ seriesId, ...binderPatch(level, patch) }, {
      onError: (err) => { setPending(null); toast.error(err.message); },
    });
  }, [mutate, seriesId, level, toast]);

  useEffect(() => { if (legacy) changeBinder(legacy); }, [legacy, changeBinder]);

  const layout = useMemo(
    () => ({ ...binderAtLevel(series, level), ...view, ...pending }),
    [series, level, view, pending],
  );
  return { layout, changeView, changeBinder };
}
