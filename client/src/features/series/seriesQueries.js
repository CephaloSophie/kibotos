import { useQueries, useQuery } from '@tanstack/react-query';
import { seriesApi } from './seriesApi.js';

export const useSeriesList = (params, { enabled = true } = {}) =>
  useQuery({ queryKey: ['series', 'list', params], queryFn: () => seriesApi.list(params), enabled });

export const useTrackedSeries = () =>
  useQuery({ queryKey: ['series', 'tracked'], queryFn: () => seriesApi.tracked(), staleTime: 30_000 });

export const useSeries = (id) =>
  useQuery({ queryKey: ['series', id], queryFn: () => seriesApi.get(id), enabled: !!id });

/**
 * Le booster de chaque série demandée : { [seriesId]: { size, countRepeats } }.
 * Tant qu'une série n'est pas chargée, elle n'apparaît pas : le serveur garde
 * de toute façon le dernier mot à la validation du lot.
 */
export function useBoosters(ids) {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  const results = useQueries({
    queries: unique.map((id) => ({ queryKey: ['series', id], queryFn: () => seriesApi.get(id), staleTime: 60_000 })),
  });
  const out = {};
  results.forEach((r, i) => { if (r.data?.booster) out[unique[i]] = { ...r.data.booster, name: r.data.name }; });
  return out;
}

export const useSeriesCards = (id, params) =>
  useQuery({
    queryKey: ['cards', id, params],
    queryFn: () => seriesApi.cards(id, params),
    enabled: !!id,
    placeholderData: (prev) => prev,
  });

export const useSeriesCounts = (id, params) =>
  useQuery({ queryKey: ['counts', id, params], queryFn: () => seriesApi.counts(id, params), enabled: !!id });
