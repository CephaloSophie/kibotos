import { qs, request } from '../../shared/api/client.js';

/** Mesures : un périmètre (collection, série, liste de favoris) ou toute la collection. */
export const boardApi = {
  board: (params) => request(`/board${qs(params)}`),
  overview: () => request('/stats'),
};
