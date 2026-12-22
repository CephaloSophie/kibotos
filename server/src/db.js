import { MongoClient } from 'mongodb';
import { config } from './config.js';

// Lues à la connexion, pas au chargement : les imports ES sont évalués
// avant le chargement du .env par le point d'entrée.
const uri = () => process.env.MONGO_URL || 'mongodb://127.0.0.1:27019';
const dbName = () => process.env.MONGO_DB || 'pokedex';

let client;
let db;

export async function connect() {
  if (db) return db;
  client = new MongoClient(uri(), {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: config.mongoPool(),
  });
  await client.connect();
  db = client.db(dbName());
  await ensureIndexes(db);
  return db;
}

export function getDb() {
  if (!db) throw new Error('Base non connectée');
  return db;
}

export async function ping() {
  await getDb().command({ ping: 1 });
  return true;
}

export const col = {
  /* Comptes et accès. */
  users: () => getDb().collection('users'),
  sessions: () => getDb().collection('sessions'),

  /* Catalogue partagé, préparé par l'administration. */
  categories: () => getDb().collection('categories'),
  series: () => getDb().collection('series'),
  cards: () => getDb().collection('cards'),
  reviews: () => getDb().collection('reviews'),
  auditLogs: () => getDb().collection('auditLogs'),

  /* Ce qui appartient à chaque collectionneur. */
  userSeries: () => getDb().collection('userSeries'),
  items: () => getDb().collection('items'),
  favorites: () => getDb().collection('favorites'),
  batches: () => getDb().collection('batches'),
  movements: () => getDb().collection('movements'),
  inventories: () => getDb().collection('inventories'),

  /* Système : les migrations déjà passées, pour qu'aucune ne repasse ; les réglages généraux. */
  migrations: () => getDb().collection('migrations'),
  settings: () => getDb().collection('settings'),

  /* Économie : un portefeuille par compte, son grand livre, ses scans du jour ; et les chiffres du jour. */
  wallets: () => getDb().collection('wallets'),
  walletOps: () => getDb().collection('walletOps'),
  scanDays: () => getDb().collection('scanDays'),
  economyDays: () => getDb().collection('economyDays'),
};

/*
 * Index du prototype mono-utilisateur. Plusieurs étaient uniques sans
 * l'utilisateur (une carte, un nom de favori, un code de série) : ils
 * interdiraient à deux collectionneurs de posséder la même carte. On les
 * retire — ce sont des index, pas des données.
 */
const LEGACY_INDEXES = {
  series: ['uniq_set_lang', 'tracked_name', 'name', 'release'],
  items: [
    'uniq_card', 'series_index', 'tags', 'favs', 'first_acquired',
    'sort_acquired', 'sort_price', 'sort_name', 'sort_qty', 'sort_index', 'sort_rarity', 'sort_series',
  ],
  favorites: ['uniq_name'],
  batches: ['created'],
  movements: ['at', 'kind_at', 'out_card', 'in_card', 'out_series'],
  inventories: ['started', 'status_started'],
  cards: ['searchName'],
  users: ['created'],
  auditLogs: ['at'],
};

async function dropLegacyIndexes(database) {
  for (const [name, indexes] of Object.entries(LEGACY_INDEXES)) {
    const collection = database.collection(name);
    let existing;
    try {
      existing = await collection.indexes();
    } catch {
      continue; // collection absente : rien à retirer
    }
    const names = new Set(existing.map((i) => i.name));
    for (const index of indexes) {
      if (names.has(index)) await collection.dropIndex(index);
    }
  }
}

/**
 * Index pensés pour beaucoup de collectionneurs et beaucoup de trafic.
 *
 * Règle d'or : **toute donnée d'un collectionneur est indexée d'abord par
 * `userId`**. Une requête ne parcourt jamais que les lignes de celui qui la
 * fait, quel que soit le nombre de comptes — et `userId` est la clé de
 * partitionnement naturelle le jour où la base devra être répartie.
 */
export async function ensureIndexes(database) {
  await dropLegacyIndexes(database);

  const c = (name) => database.collection(name);

  await Promise.all([
    c('users').createIndex({ username: 1 }, { unique: true, name: 'uniq_username' }),
    c('users').createIndex({ email: 1 }, {
      unique: true, name: 'uniq_email', partialFilterExpression: { email: { $type: 'string' } },
    }),
    c('users').createIndex({ role: 1, status: 1 }, { name: 'role_status' }),
    c('users').createIndex({ createdAt: -1, _id: -1 }, { name: 'created_id' }),
    // Liste et recherche des joueurs dans le back-office ; suiveurs d'une catégorie.
    c('users').createIndex({ status: 1, createdAt: -1, _id: -1 }, { name: 'status_created' }),
    c('users').createIndex({ searchName: 1 }, { name: 'search_name' }),
    c('users').createIndex({ categoryIds: 1 }, { name: 'categories' }),
    c('users').createIndex({ activeCategoryId: 1 }, { name: 'active_category' }),

    // Une session est retrouvée par l'empreinte de son jeton ; Mongo efface
    // lui-même les sessions expirées (index TTL).
    c('sessions').createIndex({ tokenHash: 1 }, { unique: true, name: 'uniq_token' }),
    c('sessions').createIndex({ userId: 1, lastSeenAt: -1 }, { name: 'user_seen' }),
    c('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'ttl_expires' }),

    c('categories').createIndex({ slug: 1 }, { unique: true, name: 'uniq_slug' }),
    c('categories').createIndex({ status: 1, order: 1, name: 1 }, { name: 'status_order' }),

    // Une série est unique par propriétaire (null = catalogue), catégorie,
    // code et langue : deux jeux peuvent avoir chacun leur « 103 », et deux
    // collectionneurs leur série privée « PERSO1 ».
    c('series').createIndex(
      { ownerId: 1, categoryId: 1, setNumber: 1, language: 1 },
      { unique: true, name: 'uniq_owner_cat_set_lang' },
    ),
    // Catalogue visible : { ownerId: null, status: 'published' } ou ses
    // séries privées — deux branches servies chacune dans l'ordre du nom.
    c('series').createIndex({ ownerId: 1, status: 1, categoryId: 1, name: 1 }, { name: 'visible_cat_name' }),
    c('series').createIndex({ ownerId: 1, status: 1, name: 1 }, { name: 'visible_name' }),
    c('series').createIndex({ ownerId: 1, status: 1, categoryId: 1, releaseDate: -1 }, { name: 'visible_cat_release' }),
    c('series').createIndex({ status: 1, updatedAt: -1 }, { name: 'admin_status' }),
    c('series').createIndex({ 'createdBy._id': 1, updatedAt: -1 }, { name: 'admin_author' }),
    c('series').createIndex({ categoryId: 1 }, { name: 'category' }),
    c('series').createIndex({ statsStale: 1 }, { name: 'stats_stale', partialFilterExpression: { statsStale: true } }),

    c('cards').createIndex({ seriesId: 1, index: 1 }, { unique: true, name: 'uniq_series_index' }),
    c('cards').createIndex({ seriesId: 1, priceEur: -1 }, { name: 'series_price' }),
    c('cards').createIndex({ seriesId: 1, name: 1 }, { name: 'series_name' }),
    c('cards').createIndex({ ownerId: 1, published: 1, categoryId: 1, searchName: 1 }, { name: 'visible_search' }),
    c('cards').createIndex({ rarity: 1 }, { name: 'rarity' }),
    // Lecture par la caméra : « DLR-fr-007/103 ». Pas unique : un brouillon
    // peut reprendre le code d'une série publiée, une série privée aussi.
    c('cards').createIndex(
      { identifier: 1, ownerId: 1 },
      { name: 'identifier', partialFilterExpression: { identifier: { $type: 'string' } } },
    ),

    // État d'une série pour un collectionneur : suivi, surnom, niveaux,
    // classeur, compteurs. Une ligne par (collectionneur, série).
    c('userSeries').createIndex({ userId: 1, seriesId: 1 }, { unique: true, name: 'uniq_user_series' }),
    c('userSeries').createIndex({ userId: 1, tracked: -1, name: 1 }, { name: 'user_tracked' }),
    c('userSeries').createIndex({ userId: 1, categoryId: 1, tracked: -1, name: 1 }, { name: 'user_cat_tracked' }),
    c('userSeries').createIndex({ seriesId: 1 }, { name: 'series' }),

    // La collection possédée embarque un instantané de la carte : les tris
    // globaux (valeur, nom, date) restent servis par un index. Le _id en
    // dernier champ couvre le tri complet dans les deux sens, et garde une
    // pagination stable.
    c('items').createIndex({ userId: 1, cardId: 1 }, { unique: true, name: 'uniq_user_card' }),
    c('items').createIndex({ cardId: 1 }, { name: 'card' }),
    // Le catalogue interroge une série chez tous les comptes : seule exception à `userId` en tête.
    c('items').createIndex({ seriesId: 1, userId: 1 }, { name: 'series_user' }),
    c('items').createIndex({ userId: 1, seriesId: 1, 'card.index': 1 }, { name: 'user_series' }),
    c('items').createIndex({ userId: 1, tags: 1 }, { name: 'user_tags' }),
    c('items').createIndex({ userId: 1, favoriteIds: 1 }, { name: 'user_favs' }),
    c('items').createIndex({ userId: 1, lastAcquiredAt: 1, _id: 1 }, { name: 'user_acquired' }),
    // Mêmes tris, toutes catégories confondues (« Toutes mes collections »).
    c('items').createIndex({ userId: 1, 'card.priceEur': 1, _id: 1 }, { name: 'user_price' }),
    c('items').createIndex({ userId: 1, 'card.searchName': 1, _id: 1 }, { name: 'user_name' }),
    c('items').createIndex({ userId: 1, setNumber: 1, 'card.index': 1, _id: 1 }, { name: 'user_set' }),
    c('items').createIndex({ userId: 1, quantity: 1, _id: 1 }, { name: 'user_qty' }),
    c('items').createIndex({ userId: 1, categoryId: 1, lastAcquiredAt: 1, _id: 1 }, { name: 'user_cat_acquired' }),
    c('items').createIndex({ userId: 1, categoryId: 1, 'card.priceEur': 1, _id: 1 }, { name: 'user_cat_price' }),
    c('items').createIndex({ userId: 1, categoryId: 1, 'card.searchName': 1, _id: 1 }, { name: 'user_cat_name' }),
    c('items').createIndex({ userId: 1, categoryId: 1, setNumber: 1, 'card.index': 1, _id: 1 }, { name: 'user_cat_series' }),
    c('items').createIndex({ userId: 1, categoryId: 1, quantity: 1, _id: 1 }, { name: 'user_cat_qty' }),

    c('favorites').createIndex({ userId: 1, name: 1 }, { unique: true, name: 'uniq_user_name' }),
    c('favorites').createIndex({ userId: 1, order: 1 }, { name: 'user_order' }),

    c('batches').createIndex({ userId: 1, createdAt: -1 }, { name: 'user_created' }),

    c('movements').createIndex({ userId: 1, at: -1, _id: -1 }, { name: 'user_at' }),
    c('movements').createIndex({ userId: 1, kind: 1, at: -1 }, { name: 'user_kind_at' }),
    c('movements').createIndex({ userId: 1, 'out.cardId': 1 }, { name: 'user_out_card' }),
    c('movements').createIndex({ userId: 1, 'in.cardId': 1 }, { name: 'user_in_card' }),
    c('movements').createIndex({ userId: 1, 'out.seriesId': 1 }, { name: 'user_out_series' }),

    c('movements').createIndex({ 'out.seriesId': 1 }, { name: 'out_series_all' }),

    c('wallets').createIndex({ userId: 1 }, { unique: true, name: 'uniq_user' }),
    c('wallets').createIndex({ vipUntil: 1 }, { name: 'vip', partialFilterExpression: { vipUntil: { $type: 'date' } } }),
    c('walletOps').createIndex({ userId: 1, opId: 1 }, { unique: true, name: 'uniq_user_op' }),
    c('walletOps').createIndex({ userId: 1, at: -1, _id: -1 }, { name: 'user_at' }),
    c('walletOps').createIndex({ at: 1 }, { name: 'pending', partialFilterExpression: { status: 'pending' } }),
    c('scanDays').createIndex({ userId: 1, day: 1 }, { unique: true, name: 'uniq_user_day' }),
    c('scanDays').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'ttl_expires' }),

    c('inventories').createIndex({ userId: 1, startedAt: -1 }, { name: 'user_started' }),
    c('inventories').createIndex({ userId: 1, status: 1, startedAt: -1 }, { name: 'user_status_started' }),

    // File de validation : « ce qu'on m'a assigné », « ce que j'ai envoyé ».
    c('reviews').createIndex({ submittedAt: -1, _id: -1 }, { name: 'submitted_id' }),
    c('reviews').createIndex({ status: 1, 'assignedTo._id': 1, submittedAt: -1 }, { name: 'status_assignee' }),
    c('reviews').createIndex({ status: 1, submittedAt: -1, _id: -1 }, { name: 'status_submitted' }),
    c('reviews').createIndex({ 'assignedTo._id': 1, status: 1, submittedAt: -1 }, { name: 'assignee_status' }),
    c('reviews').createIndex({ 'submittedBy._id': 1, submittedAt: -1 }, { name: 'submitter' }),
    c('reviews').createIndex({ type: 1, targetId: 1, submittedAt: -1 }, { name: 'target' }),

    // Journal : jamais purgé. Lu par date, par auteur, par cible, par série.
    c('auditLogs').createIndex({ at: -1, _id: -1 }, { name: 'at_id' }),
    c('auditLogs').createIndex({ 'actor._id': 1, at: -1 }, { name: 'actor_at' }),
    c('auditLogs').createIndex({ 'target.type': 1, 'target.id': 1, at: -1 }, { name: 'target_at' }),
    c('auditLogs').createIndex({ 'target.seriesId': 1, at: -1 }, { name: 'series_at' }),
    c('auditLogs').createIndex({ action: 1, at: -1 }, { name: 'action_at' }),
  ]);
}

export async function close() {
  if (client) await client.close();
  client = undefined;
  db = undefined;
}
