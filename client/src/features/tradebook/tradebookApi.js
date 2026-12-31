import { qs, request } from '../../shared/api/client.js';

const BATCH = 40;

/** Le carnet d'échange : ce qu'on cherche et ce qu'on cède, toutes séries réunies. */
export const tradebookApi = {
  summary: () => request('/tradebook'),
  /** Le serveur rend quarante séries à la fois : cinq cents classeurs font treize demandes. */
  cards: (ids) => Promise.all(Array.from({ length: Math.ceil(ids.length / BATCH) }, (_, i) =>
    request(`/tradebook/cards${qs({ series: ids.slice(i * BATCH, (i + 1) * BATCH).join(',') })}`))),
};
