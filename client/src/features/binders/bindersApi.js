import { BASE, qs, request } from '../../shared/api/client.js';

/** Classeur d'une série : ses pages, et le fichier à emporter ailleurs. */
export const bindersApi = {
  /** Classeurs occupés dans « Mes séries » et limite du compte. */
  limits: () => request('/series/binders'),
  view: (seriesId, params) => request(`/series/${seriesId}/binder${qs(params)}`),
  arrange: (seriesId, move) => request(`/series/${seriesId}/binder/arrange`, { method: 'POST', body: move }),
  exportUrl: (seriesId, withImages) => `${BASE}/binders/${seriesId}/export${withImages ? '?images=1' : ''}`,
  import: (binder, mode = 'merge') => request('/binders/import', { method: 'POST', body: { binder, mode } }),
};
