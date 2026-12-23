import { request } from '../../shared/api/client.js';

export const favoritesApi = {
  list: () => request('/favorites'),
  create: (body) => request('/favorites', { method: 'POST', body }),
  update: (id, body) => request(`/favorites/${id}`, { method: 'PATCH', body }),
  remove: (id) => request(`/favorites/${id}`, { method: 'DELETE' }),
  assign: (favoriteId, cardId, remove = false) =>
    request(`/favorites/${favoriteId}/cards/${cardId}`, { method: 'POST', body: { remove } }),
};
