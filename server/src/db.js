import { MongoClient } from 'mongodb';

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
    maxPoolSize: 20,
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

export const col = {
  series: () => getDb().collection('series'),
  cards: () => getDb().collection('cards'),
  items: () => getDb().collection('items'),
  favorites: () => getDb().collection('favorites'),
  batches: () => getDb().collection('batches'),
  movements: () => getDb().collection('movements'),
  inventories: () => getDb().collection('inventories'),
};

/**
 * Index pensés pour l'échelle visée : milliers de séries, dizaines de
 * milliers de cartes, et des tris/filtres sur la collection possédée.
 */
async function ensureIndexes(database) {
  const series = database.collection('series');
  const cards = database.collection('cards');
  const items = database.collection('items');
  const favorites = database.collection('favorites');
  const batches = database.collection('batches');
  const movements = database.collection('movements');
  const inventories = database.collection('inventories');

  await Promise.all([
    series.createIndex({ setNumber: 1, language: 1 }, { unique: true, name: 'uniq_set_lang' }),
    series.createIndex({ tracked: -1, name: 1 }, { name: 'tracked_name' }),
    series.createIndex({ name: 1 }, { name: 'name' }),
    series.createIndex({ releaseDate: -1 }, { name: 'release' }),

    cards.createIndex({ seriesId: 1, index: 1 }, { unique: true, name: 'uniq_series_index' }),
    cards.createIndex({ seriesId: 1, priceEur: -1 }, { name: 'series_price' }),
    cards.createIndex({ seriesId: 1, name: 1 }, { name: 'series_name' }),
    cards.createIndex({ searchName: 1 }, { name: 'searchName' }),
    cards.createIndex({ rarity: 1 }, { name: 'rarity' }),

    // La collection possédée embarque un instantané de la carte : les tris
    // globaux (valeur, nom, date) restent servis par un index.
    items.createIndex({ cardId: 1 }, { unique: true, name: 'uniq_card' }),
    items.createIndex({ seriesId: 1, 'card.index': 1 }, { name: 'series_index' }),
    items.createIndex({ tags: 1 }, { name: 'tags' }),
    items.createIndex({ favoriteIds: 1 }, { name: 'favs' }),
    items.createIndex({ firstAcquiredAt: -1 }, { name: 'first_acquired' }),

    // Tris de la vue globale. Le _id en second champ rend l'index capable de
    // couvrir le tri complet, dans un sens comme dans l'autre, ce qui évite
    // un tri en mémoire sur toute la collection.
    items.createIndex({ lastAcquiredAt: 1, _id: 1 }, { name: 'sort_acquired' }),
    items.createIndex({ 'card.priceEur': 1, _id: 1 }, { name: 'sort_price' }),
    items.createIndex({ 'card.searchName': 1, _id: 1 }, { name: 'sort_name' }),
    items.createIndex({ quantity: 1, _id: 1 }, { name: 'sort_qty' }),
    items.createIndex({ 'card.index': 1, _id: 1 }, { name: 'sort_index' }),
    items.createIndex({ 'card.rarity': 1, _id: 1 }, { name: 'sort_rarity' }),
    items.createIndex({ setNumber: 1, 'card.index': 1, _id: 1 }, { name: 'sort_series' }),

    favorites.createIndex({ name: 1 }, { unique: true, name: 'uniq_name' }),
    batches.createIndex({ createdAt: -1 }, { name: 'created' }),

    // Mouvements : ce qui sort et ce qui entre, daté. L'historique se lit à
    // l'envers, et les fiches de carte interrogent les deux côtés.
    movements.createIndex({ at: -1, _id: -1 }, { name: 'at' }),
    movements.createIndex({ kind: 1, at: -1 }, { name: 'kind_at' }),
    movements.createIndex({ 'out.cardId': 1 }, { name: 'out_card' }),
    movements.createIndex({ 'in.cardId': 1 }, { name: 'in_card' }),
    movements.createIndex({ 'out.seriesId': 1 }, { name: 'out_series' }),

    inventories.createIndex({ startedAt: -1 }, { name: 'started' }),
    inventories.createIndex({ status: 1, startedAt: -1 }, { name: 'status_started' }),
  ]);
}

export async function close() {
  if (client) await client.close();
  client = undefined;
  db = undefined;
}
