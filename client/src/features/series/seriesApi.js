import { BASE, qs, request } from '../../shared/api/client.js';

export const seriesApi = {
  list: (params) => request(`/series${qs(params)}`),
  tracked: () => request('/series/tracked'),
  get: (id) => request(`/series/${id}`),
  cards: (id, params) => request(`/series/${id}/cards${qs(params)}`),

  /** Recherche d'une carte dans tout le catalogue, possédée ou non. */
  searchCards: (params) => request(`/series/cards/search${qs(params)}`),
  counts: (id, params) => request(`/series/${id}/counts${qs(params)}`),
  update: (id, body) => request(`/series/${id}`, { method: 'PATCH', body }),

  /** Le même format, le même emplacement, pour plusieurs classeurs : { binders: [{ id, level }], binder }. */
  setBinders: (body) => request('/series/binders', { method: 'PATCH', body }),

  /** Série personnelle : contient les cartes qu'aucun import ne déclare. */
  createCustom: (body) => request('/series/custom', { method: 'POST', body }),
  addCard: (id, body) => request(`/series/${id}/cards`, { method: 'POST', body }),
  remove: (id) => request(`/series/${id}`, { method: 'DELETE' }),
  importJson: (payload, mode = 'merge', categoryId = null) =>
    request('/series/import', { method: 'POST', body: { ...payload, mode, ...(categoryId ? { categoryId } : {}) } }),
  importFiles: (formData) => request('/series/import', { method: 'POST', body: formData }),
  exportUrl: (id, withImages) => `${BASE}/series/${id}/export${withImages ? '?images=base64' : ''}`,
};
