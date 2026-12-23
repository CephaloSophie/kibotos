import { qs, request } from '../../shared/api/client.js';

/** Mouvements : échange, don, vente, perte. */
export const movementsApi = {
  list: (params) => request(`/movements${qs(params)}`),
  create: (body) => request('/movements', { method: 'POST', body }),
  cancel: (id) => request(`/movements/${id}`, { method: 'DELETE' }),
};
