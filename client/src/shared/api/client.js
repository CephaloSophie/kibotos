/** Racine de l'API, servie par le même serveur que l'application. */
export const BASE = '/api';

/*
 * Catégorie active (Pokémon, One Piece…) : envoyée avec chaque requête, le
 * serveur restreint tout à elle. `null` = toutes les catégories.
 */
let activeCategory = null;

export const setActiveCategory = (id) => { activeCategory = id ? String(id) : null; };

/** Événement émis quand la session a expiré : l'application revient à la connexion. */
export const UNAUTHORIZED_EVENT = 'kibotos:unauthorized';

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body ?? {};
  }
}

export async function request(path, { method = 'GET', body, signal, raw, quiet } = {}) {
  const init = { method, signal, headers: {}, credentials: 'same-origin' };
  if (activeCategory) init.headers['X-Kibotos-Category'] = activeCategory;
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const res = await fetch(BASE + path, init);
  if (raw) return res;

  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = { error: text.slice(0, 300) }; }
  }
  if (res.status === 401 && !quiet) window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  if (!res.ok) throw new ApiError(data?.error ?? `Erreur ${res.status}`, res.status, data);
  return data;
}

/** Transforme un objet en querystring en ignorant les valeurs vides. */
export function qs(params = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || v === false) continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}
