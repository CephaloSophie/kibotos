import { useQuery } from '@tanstack/react-query';
import { movementsApi } from './movementsApi.js';

export const useMovements = (params) =>
  useQuery({
    queryKey: ['movements', params],
    queryFn: () => movementsApi.list(params),
    placeholderData: (prev) => prev,
  });
