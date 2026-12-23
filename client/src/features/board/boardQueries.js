import { useQuery } from '@tanstack/react-query';
import { boardApi } from './boardApi.js';

export const useStats = () =>
  useQuery({ queryKey: ['stats'], queryFn: () => boardApi.overview() });

/** Tableau de bord d'un périmètre : collection entière, série, liste de favoris. */
export const useBoard = (scope = {}) =>
  useQuery({
    queryKey: ['board', scope],
    queryFn: () => boardApi.board(scope),
    placeholderData: (prev) => prev,
  });
