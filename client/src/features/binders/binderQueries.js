import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { bindersApi } from './bindersApi.js';

/** Classeurs occupés et limite du compte : { used, max, remaining } (rafraîchi avec « series »). */
export const useBinderLimits = () =>
  useQuery({ queryKey: ['series', 'binders'], queryFn: () => bindersApi.limits(), staleTime: 30_000 });

/** Une série présentée comme un classeur : une planche (ou deux) à la fois. */
export const useBinder = (id, params) =>
  useQuery({
    queryKey: ['binder', id, params],
    queryFn: () => bindersApi.view(id, params),
    enabled: !!id,
    placeholderData: (prev) => prev,
  });

/** Les pages voisines, visuels compris, avant qu'on les demande : la feuille tourne sans attendre. */
export function usePreloadedPages(id, params, pages) {
  const qc = useQueryClient();
  const key = JSON.stringify([id, params, pages]);
  useEffect(() => {
    const [seriesId, base, wanted] = JSON.parse(key);
    for (const page of wanted) {
      const near = { ...base, page };
      qc.fetchQuery({ queryKey: ['binder', seriesId, near], queryFn: () => bindersApi.view(seriesId, near), staleTime: 60_000 })
        .then((data) => {
          for (const card of data.slots.flatMap((slot) => slot.cards ?? [])) if (card?.image) new Image().src = card.image;
        })
        .catch(() => { /* on la redemandera en y allant */ });
    }
  }, [qc, key]);
}
