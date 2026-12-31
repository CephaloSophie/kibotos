import { useQuery } from '@tanstack/react-query';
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
