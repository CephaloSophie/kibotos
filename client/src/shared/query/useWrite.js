import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/** Après toute écriture, les vues dérivées (compteurs, stats) sont réinvalidées. */
export function useRefreshCollection() {
  const qc = useQueryClient();
  return useCallback(() => {
    for (const key of [
      'cards', 'counts', 'collection', 'stats', 'favorites', 'tags', 'series',
      'batches', 'binder', 'inventory', 'movements', 'board', 'tradebook',
    ]) {
      qc.invalidateQueries({ queryKey: [key] });
    }
  }, [qc]);
}

/** Une écriture qui, réussie, rafraîchit toutes les vues qui en dépendent. */
export function useWrite(mutationFn) {
  return useMutation({ mutationFn, onSuccess: useRefreshCollection() });
}
