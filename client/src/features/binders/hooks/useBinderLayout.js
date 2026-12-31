import { useCallback, useEffect, useState } from 'react';
import { readLayout, storeKey } from '../domain/binderLayout.js';

/** Format des pochettes et options d'affichage, retenus par série dans le navigateur. */
export function useBinderLayout(series) {
  const seriesId = series?._id;
  const [layout, setLayout] = useState(() => readLayout(seriesId, {
    rows: series?.binder?.rows ?? 3,
    cols: series?.binder?.cols ?? 3,
    spread: series?.binder?.spread === 2 ? 2 : 1,
    transparent: series?.binder?.transparent === true,
    showEmpty: false,
    markComplete: false,
  }));

  useEffect(() => {
    try { localStorage.setItem(storeKey(seriesId), JSON.stringify(layout)); } catch { /* stockage refusé */ }
  }, [seriesId, layout]);

  const change = useCallback((patch) => setLayout((current) => ({ ...current, ...patch })), []);
  return [layout, change];
}
