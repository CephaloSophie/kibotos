import { useCallback, useState } from 'react';
import { useTrackedSeries } from '../seriesQueries.js';

/** Série proposée par défaut dans la fenêtre d'ajout. */
export function useDefaultSeries() {
  const { data } = useTrackedSeries();
  const [last, setLast] = useState(() => localStorage.getItem('lastSeriesId') ?? '');
  const remember = useCallback((id) => {
    if (!id) return;
    localStorage.setItem('lastSeriesId', id);
    setLast(id);
  }, []);
  const list = data?.data ?? [];
  const fallback = list.find((s) => s._id === last)?._id ?? list[0]?._id ?? '';
  return { list, defaultId: fallback, remember };
}
