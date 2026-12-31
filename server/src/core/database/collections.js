import { getDb } from './connection.js';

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
