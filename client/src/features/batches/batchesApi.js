import { qs, request } from '../../shared/api/client.js';

/** Lots d'ajout : ce qu'on saisit d'un coup, corrigeable et annulable ensuite. */
export const batchesApi = {
  list: (params) => request(`/collection/batches${qs(params)}`),
  get: (id) => request(`/collection/batches/${id}`),
  create: (body) => request('/collection/batches', { method: 'POST', body }),
  updateLine: (batchId, lineId, body) =>
    request(`/collection/batches/${batchId}/lines/${lineId}`, { method: 'PATCH', body }),
  removeLine: (batchId, lineId) =>
    request(`/collection/batches/${batchId}/lines/${lineId}`, { method: 'DELETE' }),
  cancel: (id) => request(`/collection/batches/${id}`, { method: 'DELETE' }),
};
