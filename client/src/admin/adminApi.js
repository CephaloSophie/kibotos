import { qs, request } from '../api.js';

/** API de l'espace d'administration (`/api/admin`). */
export const adminApi = {
  overview: () => request('/admin/overview'),

  series: {
    list: (params) => request(`/admin/series${qs(params)}`),
    get: (id) => request(`/admin/series/${id}`),
    create: (body) => request('/admin/series', { method: 'POST', body }),
    update: (id, body) => request(`/admin/series/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/admin/series/${id}`, { method: 'DELETE' }),
    importJson: (body) => request('/admin/series/import', { method: 'POST', body }),
    importFiles: (formData) => request('/admin/series/import', { method: 'POST', body: formData }),
    submit: (id, body) => request(`/admin/series/${id}/submit`, { method: 'POST', body }),
    withdraw: (id) => request(`/admin/series/${id}/withdraw`, { method: 'POST' }),
    publish: (id) => request(`/admin/series/${id}/publish`, { method: 'POST' }),
    cards: (id, params) => request(`/admin/series/${id}/cards${qs(params)}`),
    /** Toutes les cartes en bref, pour composer les objectifs. */
    goalCards: (id) => request(`/admin/series/${id}/goals`),
    addCard: (id, body) => request(`/admin/series/${id}/cards`, { method: 'POST', body }),
    updateCard: (cardId, body) => request(`/admin/series/cards/${cardId}`, { method: 'PATCH', body }),
    removeCard: (cardId) => request(`/admin/series/cards/${cardId}`, { method: 'DELETE' }),
    prices: (id, prices) => request(`/admin/series/${id}/prices`, { method: 'PATCH', body: { prices } }),
    history: (id, params) => request(`/admin/series/${id}/history${qs(params)}`),
  },

  categories: {
    list: (params) => request(`/admin/categories${qs(params)}`),
    create: (body) => request('/admin/categories', { method: 'POST', body }),
    update: (id, body) => request(`/admin/categories/${id}`, { method: 'PATCH', body }),
    remove: (id) => request(`/admin/categories/${id}`, { method: 'DELETE' }),
    submit: (id, body) => request(`/admin/categories/${id}/submit`, { method: 'POST', body }),
    withdraw: (id) => request(`/admin/categories/${id}/withdraw`, { method: 'POST' }),
    publish: (id) => request(`/admin/categories/${id}/publish`, { method: 'POST' }),
  },

  reviews: {
    list: (params) => request(`/admin/reviews${qs(params)}`),
    get: (id) => request(`/admin/reviews/${id}`),
    reviewers: (type = 'series', review) => request(`/admin/reviews/reviewers${qs({ type, review })}`),
    approve: (id, comment) => request(`/admin/reviews/${id}/approve`, { method: 'POST', body: { comment } }),
    reject: (id, comment) => request(`/admin/reviews/${id}/reject`, { method: 'POST', body: { comment } }),
    reassign: (id, assignedTo) => request(`/admin/reviews/${id}/reassign`, { method: 'POST', body: { assignedTo } }),
  },

  users: {
    list: (params) => request(`/admin/users${qs(params)}`),
    roles: () => request('/admin/users/roles'),
    create: (body) => request('/admin/users', { method: 'POST', body }),
    update: (id, body) => request(`/admin/users/${id}`, { method: 'PATCH', body }),
    password: (id, password) => request(`/admin/users/${id}/password`, { method: 'POST', body: { password } }),
  },
  settings: {
    get: () => request('/admin/settings'),
    update: (body) => request('/admin/settings', { method: 'PATCH', body }),
  },

  audit: {
    list: (params) => request(`/admin/audit${qs(params)}`),
    actors: () => request('/admin/audit/actors'),
  },
};

export const STATUS = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  pending: { label: 'En validation', tone: 'volt' },
  published: { label: 'Publiée', tone: 'mint' },
  rejected: { label: 'Refusée', tone: 'rose' },
  approved: { label: 'Validée', tone: 'mint' },
  withdrawn: { label: 'Retirée', tone: 'neutral' },
};

/** Ce que dit chaque ligne du journal, en français. */
export const ACTIONS = {
  'series.create': 'a créé la série',
  'series.import': 'a importé la série',
  'series.reimport': 'a réimporté la série',
  'series.update': 'a modifié la série',
  'series.delete': 'a supprimé la série',
  'series.submit': 'a envoyé en validation la série',
  'series.withdraw': 'a retiré de la validation la série',
  'series.approve': 'a validé la série',
  'series.reject': 'a refusé la série',
  'series.publish': 'a publié la série',
  'card.create': 'a ajouté la carte',
  'card.update': 'a modifié la carte',
  'card.price': 'a changé le prix de',
  'card.delete': 'a supprimé la carte',
  'category.create': 'a proposé la catégorie',
  'category.update': 'a modifié la catégorie',
  'category.delete': 'a supprimé la catégorie',
  'category.submit': 'a envoyé en validation la catégorie',
  'category.withdraw': 'a retiré de la validation la catégorie',
  'category.approve': 'a validé la catégorie',
  'category.reject': 'a refusé la catégorie',
  'category.publish': 'a publié la catégorie',
  'review.reassign': 'a réassigné la validation de',
  'user.create': 'a créé le compte',
  'user.update': 'a modifié le compte',
  'user.password': 'a changé le mot de passe de',
  'settings.update': 'a modifié les réglages',
};

export const FIELD_LABELS = {
  name: 'nom', code: 'code', setNumber: 'numéro de série', language: 'langue', categoryId: 'catégorie',
  releaseDate: 'date de sortie', printedTotal: 'total imprimé', booster: 'booster', goals: 'objectifs', source: 'source', priceSource: 'source des prix',
  notes: 'notes', index: 'position', number: 'numéro', rarity: 'rareté', illustrator: 'illustrateur',
  basePriceEur: 'prix source', versions: 'versions', image: 'visuel', role: 'rôle', status: 'statut',
  displayName: 'nom affiché', maxBinders: 'limite de classeurs', slug: 'identifiant', description: 'description', icon: 'icône', color: 'couleur', order: 'ordre',
};

/** Lit un fichier image et le rend en `data:…;base64,…`. */
export const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
  reader.readAsDataURL(file);
});
