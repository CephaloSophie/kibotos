import { request } from '../../shared/api/client.js';

/** Compte : connexion, profil, catégories suivies, appareils. */
export const authApi = {
  me: () => request('/auth/me', { quiet: true }),
  login: (body) => request('/auth/login', { method: 'POST', body, quiet: true }),
  register: (body) => request('/auth/register', { method: 'POST', body, quiet: true }),
  logout: () => request('/auth/logout', { method: 'POST', quiet: true }),
  update: (body) => request('/auth/me', { method: 'PATCH', body }),
  /** `{ password, username }` : efface le compte et tout ce qu'il possède. */
  deleteMe: (body) => request('/auth/me', { method: 'DELETE', body }),
  password: (body) => request('/auth/password', { method: 'POST', body }),
  sessions: () => request('/auth/sessions'),
  revokeSession: (id) => request(`/auth/sessions/${id}`, { method: 'DELETE' }),
};
