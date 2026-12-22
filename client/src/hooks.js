import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from './api.js';

/* ------------------------------------------------------------- lectures */

export const useSeriesList = (params) =>
  useQuery({ queryKey: ['series', 'list', params], queryFn: () => api.series.list(params) });

export const useTrackedSeries = () =>
  useQuery({ queryKey: ['series', 'tracked'], queryFn: () => api.series.tracked(), staleTime: 30_000 });

export const useSeries = (id) =>
  useQuery({ queryKey: ['series', id], queryFn: () => api.series.get(id), enabled: !!id });

/**
 * Le booster de chaque série demandée : { [seriesId]: { size, countRepeats } }.
 * Tant qu'une série n'est pas chargée, elle n'apparaît pas : le serveur garde
 * de toute façon le dernier mot à la validation du lot.
 */
export function useBoosters(ids) {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  const results = useQueries({
    queries: unique.map((id) => ({ queryKey: ['series', id], queryFn: () => api.series.get(id), staleTime: 60_000 })),
  });
  const out = {};
  results.forEach((r, i) => { if (r.data?.booster) out[unique[i]] = { ...r.data.booster, name: r.data.name }; });
  return out;
}

/** Diamants, VIP, scans et boutique ; `enabled: false` tant que le back-office n'a rien publié. */
export const useEconomy = () =>
  useQuery({ queryKey: ['economy'], queryFn: () => api.economy.state(), staleTime: 60_000 });

/** L'application s'ouvre : les diamants du jour. Le serveur ne les donne qu'une fois. */
export function useDailyDiamonds(onGranted) {
  const qc = useQueryClient();
  useEffect(() => {
    api.economy.connexion().then(({ granted, state }) => {
      qc.setQueryData(['economy'], state);
      if (granted) onGranted(granted);
    }).catch(() => { /* la collection s'ouvre sans eux */ });
    // Une fois par ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Classeurs occupés et limite du compte : { used, max, remaining } (rafraîchi avec « series »). */
export const useBinderLimits = () =>
  useQuery({ queryKey: ['series', 'binders'], queryFn: () => api.series.binders(), staleTime: 30_000 });

export const useSeriesCards = (id, params) =>
  useQuery({
    queryKey: ['cards', id, params],
    queryFn: () => api.series.cards(id, params),
    enabled: !!id,
    placeholderData: (prev) => prev,
  });

export const useSeriesCounts = (id, params) =>
  useQuery({ queryKey: ['counts', id, params], queryFn: () => api.series.counts(id, params), enabled: !!id });

/** Une série présentée comme un classeur : une planche (ou deux) à la fois. */
export const useBinder = (id, params) =>
  useQuery({
    queryKey: ['binder', id, params],
    queryFn: () => api.series.binder(id, params),
    enabled: !!id,
    placeholderData: (prev) => prev,
  });

export const useDuplicateFacets = () =>
  useQuery({
    queryKey: ['collection', 'duplicates', 'facets'],
    queryFn: () => api.collection.duplicateFacets(),
    staleTime: 15_000,
  });

export const useCollectionCards = (params) =>
  useQuery({
    queryKey: ['collection', 'cards', params],
    queryFn: () => api.collection.cards(params),
    placeholderData: (prev) => prev,
  });

/** Totaux de la sélection : requête séparée pour ne pas retarder la grille. */
export const useCollectionSummary = (params) =>
  useQuery({
    queryKey: ['collection', 'summary', params],
    queryFn: () => api.collection.summary(params),
    placeholderData: (prev) => prev,
  });

export const useCardDetail = (cardId) =>
  useQuery({
    queryKey: ['collection', 'card', cardId],
    queryFn: () => api.collection.card(cardId),
    enabled: !!cardId,
  });

export const useFavorites = () =>
  useQuery({ queryKey: ['favorites'], queryFn: () => api.favorites.list(), staleTime: 15_000 });

export const useTags = () =>
  useQuery({ queryKey: ['tags'], queryFn: () => api.collection.tags(), staleTime: 15_000 });

export const useStats = () =>
  useQuery({ queryKey: ['stats'], queryFn: () => api.stats.overview() });

export const useRarityStats = () =>
  useQuery({ queryKey: ['stats', 'rarities'], queryFn: () => api.stats.rarities() });

export const useBatches = (params) =>
  useQuery({ queryKey: ['batches', params], queryFn: () => api.collection.batches(params) });

export const useBatch = (id) =>
  useQuery({ queryKey: ['batches', 'one', id], queryFn: () => api.collection.batch(id), enabled: !!id });

/** Tableau de bord d'un périmètre : collection entière, série, liste de favoris. */
export const useBoard = (scope = {}) =>
  useQuery({
    queryKey: ['board', scope],
    queryFn: () => api.board(scope),
    placeholderData: (prev) => prev,
  });

/* ----------------------------------------------------------- inventaire */

export const useInventoryOverview = () =>
  useQuery({ queryKey: ['inventory', 'overview'], queryFn: () => api.inventory.overview() });

export const useInventorySeries = (params) =>
  useQuery({
    queryKey: ['inventory', 'series', params],
    queryFn: () => api.inventory.series(params),
    placeholderData: (prev) => prev,
  });

export const useInventoryCards = (params, enabled = true) =>
  useQuery({
    queryKey: ['inventory', 'cards', params],
    queryFn: () => api.inventory.cards(params),
    enabled,
    placeholderData: (prev) => prev,
  });

export const useInventoryIssues = () =>
  useQuery({ queryKey: ['inventory', 'issues'], queryFn: () => api.inventory.issues() });

export const useInventorySessions = (params) =>
  useQuery({ queryKey: ['inventory', 'sessions', params], queryFn: () => api.inventory.sessions(params) });

export const useInventorySession = (id) =>
  useQuery({
    queryKey: ['inventory', 'session', id],
    queryFn: () => api.inventory.session(id),
    enabled: !!id,
  });

export const useMovements = (params) =>
  useQuery({
    queryKey: ['movements', params],
    queryFn: () => api.movements.list(params),
    placeholderData: (prev) => prev,
  });

/* ------------------------------------------------------------ écritures */

/** Après toute écriture, les vues dérivées (compteurs, stats) sont réinvalidées. */
export function useRefreshCollection() {
  const qc = useQueryClient();
  return useCallback(() => {
    for (const key of [
      'cards', 'counts', 'collection', 'stats', 'favorites', 'tags', 'series',
      'batches', 'binder', 'inventory', 'movements', 'board',
    ]) {
      qc.invalidateQueries({ queryKey: [key] });
    }
  }, [qc]);
}

export function useCollectionMutations() {
  const refresh = useRefreshCollection();
  const opts = { onSuccess: refresh };

  return {
    increment: useMutation({
      mutationFn: ({ cardId, delta = 1, acquiredAt }) => api.collection.increment(cardId, delta, { acquiredAt }),
      ...opts,
    }),
    updateCard: useMutation({
      mutationFn: ({ cardId, ...body }) => api.collection.update(cardId, body),
      ...opts,
    }),
    removeCard: useMutation({ mutationFn: ({ cardId }) => api.collection.remove(cardId), ...opts }),
    updateCopy: useMutation({
      mutationFn: ({ cardId, copyId, ...body }) => api.collection.updateCopy(cardId, copyId, body),
      ...opts,
    }),
    removeCopy: useMutation({
      mutationFn: ({ cardId, copyId }) => api.collection.removeCopy(cardId, copyId),
      ...opts,
    }),
    assignFavorite: useMutation({
      mutationFn: ({ favoriteId, cardId, remove }) => api.favorites.assign(favoriteId, cardId, remove),
      ...opts,
    }),
    createBatch: useMutation({ mutationFn: (body) => api.collection.createBatch(body), ...opts }),
    updateLine: useMutation({
      mutationFn: ({ batchId, lineId, ...body }) => api.collection.updateLine(batchId, lineId, body),
      ...opts,
    }),
    removeLine: useMutation({
      mutationFn: ({ batchId, lineId }) => api.collection.removeLine(batchId, lineId),
      ...opts,
    }),
    cancelBatch: useMutation({ mutationFn: ({ batchId }) => api.collection.cancelBatch(batchId), ...opts }),
    bulkAdd: useMutation({ mutationFn: (body) => api.collection.bulk(body), ...opts }),
    importCollection: useMutation({
      mutationFn: ({ payload, mode }) => api.collection.import(payload, mode),
      ...opts,
    }),
    trackSeries: useMutation({
      mutationFn: ({ seriesId, tracked }) => api.series.update(seriesId, { tracked }),
      ...opts,
    }),
    /** Surnom, nombre de fois, noms de niveaux, format de classeur. */
    updateSeries: useMutation({
      mutationFn: ({ seriesId, ...body }) => api.series.update(seriesId, body),
      ...opts,
    }),
    createCustomSeries: useMutation({ mutationFn: (body) => api.series.createCustom(body), ...opts }),
    addCustomCard: useMutation({
      mutationFn: ({ seriesId, ...body }) => api.series.addCard(seriesId, body),
      ...opts,
    }),
    deleteSeries: useMutation({ mutationFn: ({ seriesId }) => api.series.remove(seriesId), ...opts }),
    createFavorite: useMutation({ mutationFn: (body) => api.favorites.create(body), ...opts }),
    updateFavorite: useMutation({
      mutationFn: ({ id, ...body }) => api.favorites.update(id, body),
      ...opts,
    }),
    removeFavorite: useMutation({ mutationFn: ({ id }) => api.favorites.remove(id), ...opts }),

    /* Mouvements : une carte qui part, parfois une qui arrive. */
    createMovement: useMutation({ mutationFn: (body) => api.movements.create(body), ...opts }),
    cancelMovement: useMutation({ mutationFn: ({ id }) => api.movements.cancel(id), ...opts }),

    /* Pointage physique. */
    openSession: useMutation({ mutationFn: (body) => api.inventory.openSession(body), ...opts }),
    countLine: useMutation({
      mutationFn: ({ id, lineId, counted }) => api.inventory.countLine(id, lineId, counted),
      ...opts,
    }),
    confirmRest: useMutation({ mutationFn: ({ id }) => api.inventory.confirmRest(id), ...opts }),
    closeSession: useMutation({
      mutationFn: ({ id, ...body }) => api.inventory.closeSession(id, body),
      ...opts,
    }),
    abandonSession: useMutation({ mutationFn: ({ id }) => api.inventory.abandonSession(id), ...opts }),
  };
}

/* --------------------------------------------------------------- divers */

/**
 * État de requête synchronisé avec l'URL : les filtres, le tri et la page
 * sont partageables et survivent au rafraîchissement.
 */
export function useQueryState(defaults = {}) {
  const [params, setParams] = useSearchParams();

  const query = useMemo(() => {
    const out = { ...defaults };
    for (const [k, v] of params.entries()) out[k] = k === 'page' || k === 'limit' ? Number(v) : v;
    return out;
  }, [params, JSON.stringify(defaults)]);

  const update = useCallback((patch) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === null || v === '' || v === defaults[k]) next.delete(k);
        else next.set(k, String(v));
      }
      if (!('page' in patch)) next.delete('page');
      return next;
    }, { replace: true });
  }, [setParams, JSON.stringify(defaults)]);

  return [query, update];
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Vrai tant que la requête média correspond — se met à jour au redimensionnement
 * et à la rotation de l'appareil.
 */
export function useMediaQuery(query) {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

export function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? 'dark');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
    localStorage.setItem('theme', theme);
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}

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
