import { qs, request } from '../../shared/api/client.js';

/** Inventaire : confronter l'application et les vraies cartes. */
export const inventoryApi = {
  overview: () => request('/inventory/overview'),
  series: (params) => request(`/inventory/series${qs(params)}`),
  cards: (params) => request(`/inventory/cards${qs(params)}`),
  issues: () => request('/inventory/issues'),

  sessions: (params) => request(`/inventory/sessions${qs(params)}`),
  session: (id) => request(`/inventory/sessions/${id}`),
  openSession: (body) => request('/inventory/sessions', { method: 'POST', body }),
  countLine: (id, lineId, counted) =>
    request(`/inventory/sessions/${id}/lines/${lineId}`, { method: 'PATCH', body: { counted } }),
  confirmRest: (id) => request(`/inventory/sessions/${id}/confirm-rest`, { method: 'POST' }),
  closeSession: (id, body) => request(`/inventory/sessions/${id}/close`, { method: 'POST', body }),
  abandonSession: (id) => request(`/inventory/sessions/${id}/abandon`, { method: 'POST' }),
};
