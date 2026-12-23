import { useQuery } from '@tanstack/react-query';
import { batchesApi } from './batchesApi.js';

export const useBatches = (params) =>
  useQuery({ queryKey: ['batches', params], queryFn: () => batchesApi.list(params) });

export const useBatch = (id) =>
  useQuery({ queryKey: ['batches', 'one', id], queryFn: () => batchesApi.get(id), enabled: !!id });
