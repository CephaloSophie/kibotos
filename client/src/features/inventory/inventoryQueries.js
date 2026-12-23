import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from './inventoryApi.js';

export const useInventoryOverview = () =>
  useQuery({ queryKey: ['inventory', 'overview'], queryFn: () => inventoryApi.overview() });

export const useInventorySeries = (params) =>
  useQuery({
    queryKey: ['inventory', 'series', params],
    queryFn: () => inventoryApi.series(params),
    placeholderData: (prev) => prev,
  });

export const useInventoryCards = (params, enabled = true) =>
  useQuery({
    queryKey: ['inventory', 'cards', params],
    queryFn: () => inventoryApi.cards(params),
    enabled,
    placeholderData: (prev) => prev,
  });

export const useInventoryIssues = () =>
  useQuery({ queryKey: ['inventory', 'issues'], queryFn: () => inventoryApi.issues() });

export const useInventorySessions = (params) =>
  useQuery({ queryKey: ['inventory', 'sessions', params], queryFn: () => inventoryApi.sessions(params) });

export const useInventorySession = (id) =>
  useQuery({
    queryKey: ['inventory', 'session', id],
    queryFn: () => inventoryApi.session(id),
    enabled: !!id,
  });
