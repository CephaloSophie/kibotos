import { useQuery } from '@tanstack/react-query';
import { collectionApi } from './collectionApi.js';

export const useDuplicateFacets = () =>
  useQuery({
    queryKey: ['collection', 'duplicates', 'facets'],
    queryFn: () => collectionApi.duplicateFacets(),
    staleTime: 15_000,
  });

export const useCollectionCards = (params) =>
  useQuery({
    queryKey: ['collection', 'cards', params],
    queryFn: () => collectionApi.cards(params),
    placeholderData: (prev) => prev,
  });

/** Totaux de la sélection : requête séparée pour ne pas retarder la grille. */
export const useCollectionSummary = (params) =>
  useQuery({
    queryKey: ['collection', 'summary', params],
    queryFn: () => collectionApi.summary(params),
    placeholderData: (prev) => prev,
  });

export const useCardDetail = (cardId) =>
  useQuery({
    queryKey: ['collection', 'card', cardId],
    queryFn: () => collectionApi.card(cardId),
    enabled: !!cardId,
  });

export const useTags = () =>
  useQuery({ queryKey: ['tags'], queryFn: () => collectionApi.tags(), staleTime: 15_000 });
