const BASE = '/api';

/*
 * Catégorie active (Pokémon, One Piece…) : envoyée avec chaque requête, le
 * serveur restreint tout à elle. `null` = toutes les catégories.
 */
let activeCategory = null;
export const setActiveCategory = (id) => { activeCategory = id ? String(id) : null; };
export const getActiveCategory = () => activeCategory;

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

export const api = {
  health: () => request('/health'),

  /** Compte : connexion, profil, catégories suivies, appareils. */
  auth: {
    config: () => request('/auth/config', { quiet: true }),
    me: () => request('/auth/me', { quiet: true }),
    login: (body) => request('/auth/login', { method: 'POST', body, quiet: true }),
    register: (body) => request('/auth/register', { method: 'POST', body, quiet: true }),
    logout: () => request('/auth/logout', { method: 'POST', quiet: true }),
    update: (body) => request('/auth/me', { method: 'PATCH', body }),
    password: (body) => request('/auth/password', { method: 'POST', body }),
    sessions: () => request('/auth/sessions'),
    revokeSession: (id) => request(`/auth/sessions/${id}`, { method: 'DELETE' }),
  },

  categories: {
    list: () => request('/categories'),
  },

  /** Classeur d'une série : réglages et cartes possédées, à emporter ailleurs. */
  binders: {
    exportUrl: (seriesId, withImages) => `${BASE}/binders/${seriesId}/export${withImages ? '?images=1' : ''}`,
    import: (binder, mode = 'merge') => request('/binders/import', { method: 'POST', body: { binder, mode } }),
  },

  series: {
    list: (params) => request(`/series${qs(params)}`),
    tracked: () => request('/series/tracked'),
    /** Classeurs occupés dans « Mes séries » et limite du compte. */
    binders: () => request('/series/binders'),
    get: (id) => request(`/series/${id}`),
    cards: (id, params) => request(`/series/${id}/cards${qs(params)}`),

    /** Recherche d'une carte dans tout le catalogue, possédée ou non. */
    searchCards: (params) => request(`/series/cards/search${qs(params)}`),
    counts: (id, params) => request(`/series/${id}/counts${qs(params)}`),
    binder: (id, params) => request(`/series/${id}/binder${qs(params)}`),
    update: (id, body) => request(`/series/${id}`, { method: 'PATCH', body }),

    /** Série personnelle : contient les cartes qu'aucun import ne déclare. */
    createCustom: (body) => request('/series/custom', { method: 'POST', body }),
    addCard: (id, body) => request(`/series/${id}/cards`, { method: 'POST', body }),
    remove: (id) => request(`/series/${id}`, { method: 'DELETE' }),
    importJson: (payload, mode = 'merge', categoryId = null) =>
      request('/series/import', { method: 'POST', body: { ...payload, mode, ...(categoryId ? { categoryId } : {}) } }),
    importFiles: (formData) => request('/series/import', { method: 'POST', body: formData }),
    exportUrl: (id, withImages) => `${BASE}/series/${id}/export${withImages ? '?images=base64' : ''}`,
  },

  collection: {
    cards: (params) => request(`/collection/cards${qs(params)}`),
    summary: (params) => request(`/collection/summary${qs(params)}`),
    duplicateFacets: () => request('/collection/duplicates/facets'),
    card: (cardId) => request(`/collection/cards/${cardId}`),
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

    createBatch: (body) => request('/collection/batches', { method: 'POST', body }),
    batches: (params) => request(`/collection/batches${qs(params)}`),
    batch: (id) => request(`/collection/batches/${id}`),
    updateLine: (batchId, lineId, body) =>
      request(`/collection/batches/${batchId}/lines/${lineId}`, { method: 'PATCH', body }),
    removeLine: (batchId, lineId) =>
      request(`/collection/batches/${batchId}/lines/${lineId}`, { method: 'DELETE' }),
    cancelBatch: (id) => request(`/collection/batches/${id}`, { method: 'DELETE' }),

    /** Sauvegarde et rechargement de ce que vous possédez. */
    exportUrl: () => `${BASE}/collection/export`,
    templateUrl: () => `${BASE}/collection/template`,
    exportData: () => request('/collection/export?download=0'),
    import: (payload, mode = 'merge') =>
      request('/collection/import', { method: 'POST', body: { payload, mode } }),
    bulk: (body) => request('/collection/bulk', { method: 'POST', body }),
  },

  favorites: {
    list: () => request('/favorites'),
    create: (body) => request('/favorites', { method: 'POST', body }),
    update: (id, body) => request(`/favorites/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/favorites/${id}`, { method: 'DELETE' }),
    assign: (favoriteId, cardId, remove = false) =>
      request(`/favorites/${favoriteId}/cards/${cardId}`, { method: 'POST', body: { remove } }),
  },

  /** Diamants, VIP, scans, boutique : réglés dans le back-office. */
  economy: {
    state: () => request('/economy'),
    connexion: () => request('/economy/connexion', { method: 'POST' }),
    convert: (body) => request('/economy/binders', { method: 'POST', body }),
    buy: (body) => request('/economy/purchases', { method: 'POST', body }),
  },

  /** Tableau de bord : global, d'une série, ou d'une liste de favoris. */
  board: (params) => request(`/board${qs(params)}`),

  stats: {
    overview: () => request('/stats'),
    rarities: () => request('/stats/rarities'),
  },

  /** Inventaire : confronter l'application et les vraies cartes. */
  inventory: {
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
  },

  /** Mouvements : échange, don, vente, perte. */
  movements: {
    list: (params) => request(`/movements${qs(params)}`),
    create: (body) => request('/movements', { method: 'POST', body }),
    cancel: (id) => request(`/movements/${id}`, { method: 'DELETE' }),
  },
};

/* ------------------------------------------------------------ mouvements */

/**
 * Les quatre façons dont une carte quitte la collection.
 *
 * L'échange est le seul qui fasse aussi entrer une carte ; la vente est la
 * seule qui porte un prix.
 */
export const MOVEMENT_KINDS = {
  trade: { label: 'Échange', verb: 'Échanger', needsIn: true, hasPrice: false },
  gift: { label: 'Don', verb: 'Donner', needsIn: false, hasPrice: false },
  sale: { label: 'Vente', verb: 'Vendre', needsIn: false, hasPrice: true },
  loss: { label: 'Perte', verb: 'Déclarer perdue', needsIn: false, hasPrice: false },
};

/** Prix de vente appliqué quand on ne le précise pas. */
export const DEFAULT_SALE_PRICE = 0.1;

/* --------------------------------------------------------------- formats */

const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const eurCompact = new Intl.NumberFormat('fr-FR', {
  style: 'currency', currency: 'EUR', maximumFractionDigits: 0,
});
const num = new Intl.NumberFormat('fr-FR');

export const money = (v) => (v === null || v === undefined ? '—' : eur.format(v));
export const moneyShort = (v) => {
  if (v === null || v === undefined) return '—';
  return Math.abs(v) >= 100 ? eurCompact.format(v) : eur.format(v);
};
export const count = (v) => num.format(v ?? 0);

export const dateShort = (v) =>
  v ? new Date(v).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const dateLong = (v) =>
  v ? new Date(v).toLocaleString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
export const dateInput = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '');

/* ------------------------------------------------------ noms et niveaux */

/**
 * Nombre maximum de fois qu'une même série peut être refaite (bornes serveur).
 */
export const MAX_LEVELS = 20;

/**
 * Surnom libre d'une série ou d'un de ses niveaux.
 *
 * Le vrai nom de la série est celui de l'import : il reste affiché partout et
 * n'est jamais modifiable. Le surnom vient en plus — un par série, et un par
 * niveau si vous faites la série plusieurs fois.
 */
export const nickname = (series, level = 1) => {
  if (!series) return null;
  const labels = series.runLabels ?? {};
  const own = labels[level] ?? labels[String(level)] ?? null;
  if (own) return own;
  return level === 1 ? series.alias ?? null : null;
};

/** « Série faite 2 fois » → libellé court d'un niveau. */
export const levelName = (level) => (level <= 1 ? '1ʳᵉ fois' : `${level}ᵉ fois`);

/** Compteurs du niveau demandé, calculés par le serveur depuis les quantités. */
export const levelStats = (series, level = 1) => {
  const levels = series?.stats?.levels ?? [];
  const hit = levels.find((l) => l.level === level);
  if (hit) return hit;
  const total = series?.totalCards ?? 0;
  return { level, owned: 0, missing: total, completion: 0, valueEur: 0 };
};

/** Combien de fois cette série est jouable d'après ce que vous détenez. */
export const levelsAvailable = (series) => {
  const declared = Math.max(1, series?.runs ?? 1);
  const held = series?.stats?.maxCopies ?? 1;
  return Math.min(MAX_LEVELS, Math.max(declared, held, 1));
};

/* ----------------------------------------------------------------- prix */

/**
 * Majoration appliquée au prix source : `pc = p + (6 × p) / 10`.
 *
 * Le serveur stocke déjà la valeur majorée dans `priceEur` — c'est elle qui
 * sert partout. `basePriceEur` garde le prix d'origine, affiché seulement sur
 * la fiche d'une carte, à titre de référence.
 */
export const PRICE_MARKUP = 0.6;
export const marketPrice = (base) => (
  base === null || base === undefined || base === '' || !Number.isFinite(Number(base))
    ? null
    : Math.round((Number(base) * (1 + PRICE_MARKUP)) * 100) / 100
);

/** Chemin d'affichage d'un visuel (local, sinon CDN d'origine). */
export const imageUrl = (card) => {
  if (!card) return null;
  if (card.image) return `/${String(card.image).replace(/^\/+/, '')}`;
  return card.remoteImage ?? null;
};
