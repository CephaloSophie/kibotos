import { useCallback, useEffect, useMemo, useState } from 'react';
import { useBinder, usePreloadedPages } from '../binderQueries.js';

const TURN_LIMIT_MS = 1200;

/**
 * La page affichée, et toutes les façons d'en changer : page exacte, page d'une
 * carte, prochaine page qui a un trou. `turn` dit dans quel sens la feuille
 * tourne, et ce qu'elle quitte ; `null` tant que la page demandée n'est pas là.
 */
export function useBinderPages({ seriesId, layout, spread, level, goal }) {
  const [request, setRequest] = useState({ page: 1 });
  const [turn, setTurn] = useState(null);

  /* Changer de format, de niveau ou d'objectif ramène au début : les pages n'ont plus
     la même contenance, donc l'ancien numéro ne veut plus rien dire. */
  useEffect(() => { setTurn(null); setRequest({ page: 1 }); }, [layout.rows, layout.cols, level, goal]);

  const shape = useMemo(() => ({
    rows: layout.rows,
    cols: layout.cols,
    spread,
    transparent: layout.transparent ? 1 : undefined,
    level: level > 1 ? level : undefined,
    goal,
  }), [layout.rows, layout.cols, layout.transparent, level, spread, goal]);
  const params = useMemo(() => ({ ...shape, ...request }), [shape, request]);

  const { data, isFetching, isPlaceholderData: isWaiting } = useBinder(seriesId, params);
  const turning = turn && !isWaiting && data && data.page !== turn.from.page ? turn : null;
  const endTurn = useCallback(() => setTurn(null), []);

  // Sans animation (réglage du système, onglet caché), rien n'annoncerait la fin : l'ancienne page resterait dessus.
  useEffect(() => {
    if (!turning) return undefined;
    const timer = setTimeout(endTurn, TURN_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [turning, endTurn]);

  const go = useCallback((page, direction) => {
    if (!page) return;
    setTurn(direction && data ? { direction, from: data } : null);
    setRequest({ page });
  }, [data]);

  /** Aller à une page en tournant dans le bon sens. */
  const goTo = (page) => {
    const first = data?.slots.find((slot) => slot.page)?.page ?? 1;
    go(page, page > first ? 'next' : 'prev');
  };

  const seek = (kind, dir) => {
    setTurn(data ? { direction: dir === 'prev' ? 'prev' : 'next', from: data } : null);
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

  return { data, isFetching, isWaiting, turn: turning, endTurn, goTo, seek, find, nav, next, previous };
}
