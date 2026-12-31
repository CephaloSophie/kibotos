import { BASE, qs, request } from '../../shared/api/client.js';

export const collectionApi = {
  cards: (params) => request(`/collection/cards${qs(params)}`),
  summary: (params) => request(`/collection/summary${qs(params)}`),
  duplicateFacets: () => request('/collection/duplicates/facets'),
  card: (cardId) => request(`/collection/cards/${cardId}`),
  /** Retrouve la carte d'une référence tapée, comme « 001/103 ». */
  resolve: (ref, seriesId) => request(`/collection/resolve${qs({ ref, seriesId })}`),
  update: (cardId, body) => request(`/collection/cards/${cardId}`, { method: 'PATCH', body }),
  remove: (cardId) => request(`/collection/cards/${cardId}`, { method: 'DELETE' }),
  increment: (cardId, delta = 1, extra = {}) =>
    request(`/collection/cards/${cardId}/increment`, { method: 'POST', body: { delta, ...extra } }),
  updateCopy: (cardId, copyId, body) =>
    request(`/collection/cards/${cardId}/copies/${copyId}`, { method: 'PATCH', body }),
  removeCopy: (cardId, copyId) =>
    request(`/collection/cards/${cardId}/copies/${copyId}`, { method: 'DELETE' }),
  tags: () => request('/collection/tags'),

  /** Sauvegarde et rechargement de ce que vous possédez. */
  exportUrl: () => `${BASE}/collection/export`,
  templateUrl: () => `${BASE}/collection/template`,
  import: (payload, mode = 'merge') =>
    request('/collection/import', { method: 'POST', body: { payload, mode } }),
  bulk: (body) => request('/collection/bulk', { method: 'POST', body }),
};
