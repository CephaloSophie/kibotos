import { request } from '../../shared/api/client.js';

/** Diamants, VIP, scans, boutique : réglés dans le back-office. */
export const economyApi = {
  state: () => request('/economy'),
  connexion: () => request('/economy/connexion', { method: 'POST' }),
  convert: (body) => request('/economy/binders', { method: 'POST', body }),
  buy: (body) => request('/economy/purchases', { method: 'POST', body }),
};
