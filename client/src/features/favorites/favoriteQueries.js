import { useQuery } from '@tanstack/react-query';
import { favoritesApi } from './favoritesApi.js';

export const useFavorites = () =>
  useQuery({ queryKey: ['favorites'], queryFn: () => favoritesApi.list(), staleTime: 15_000 });
