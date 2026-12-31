import { useCallback, useEffect, useMemo, useState } from 'react';
import { useBinder, usePreloadedPages } from '../binderQueries.js';

/**
 * La page affichée, et toutes les façons d'en changer : page exacte, page d'une
 * carte, prochaine page qui a un trou. `turn` dit de quel côté la feuille tombe.
 */
export function useBinderPages({ seriesId, layout, spread, level, goal }) {
  const [request, setRequest] = useState({ page: 1 });
  const [turn, setTurn] = useState(null);

  /* Changer de format, de niveau ou d'objectif ramène au début : les pages n'ont plus
     la même contenance, donc l'ancien numéro ne veut plus rien dire. */
  useEffect(() => { setRequest({ page: 1 }); }, [layout.rows, layout.cols, level, goal]);

  const shape = useMemo(() => ({
    rows: layout.rows,
    cols: layout.cols,
    spread,
    transparent: layout.transparent ? 1 : undefined,
    level: level > 1 ? level : undefined,
    goal,
  }), [layout.rows, layout.cols, layout.transparent, level, spread, goal]);
  const params = useMemo(() => ({ ...shape, ...request }), [shape, request]);

  const { data, isFetching } = useBinder(seriesId, params);

  const go = useCallback((page, direction) => {
    if (!page) return;
    setTurn(direction ?? null);
    setRequest({ page });
  }, []);

  /** Aller à une page en tournant dans le bon sens. */
  const goTo = (page) => {
    const first = data?.slots.find((slot) => slot.page)?.page ?? 1;
    go(page, page > first ? 'next' : 'prev');
  };

  const seek = (kind, dir) => {
    setTurn(dir === 'prev' ? 'prev' : 'next');
    setRequest({
      page: data?.page ?? 1,
      seek: kind,
      dir,
      from: dir === 'prev' ? data?.firstVisible ?? 1 : data?.lastVisible ?? 1,
    });
  };

  const find = (text) => { setTurn(null); setRequest({ find: text }); };

  const nav = data?.nav;
  usePreloadedPages(seriesId, shape, [nav?.next, nav?.prev].filter(Boolean));
  const next = useCallback(() => go(nav?.next, 'next'), [go, nav]);
  const previous = useCallback(() => go(nav?.prev, 'prev'), [go, nav]);

  return { data, isFetching, turn, endTurn: () => setTurn(null), goTo, seek, find, nav, next, previous };
}
