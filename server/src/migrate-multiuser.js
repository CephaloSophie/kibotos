import { col } from './db.js';
import { actorOf } from './audit.js';
import { recomputeUserStats, refreshSeriesCatalog } from './user-stats.js';

/**
 * Passage du prototype mono-utilisateur à plusieurs comptes.
 *
 * Avant : une seule collection, sans propriétaire ; les réglages de chaque
 * série (suivi, surnom, niveaux, classeur, couleur, compteurs) sur la série
 * elle-même ; aucune catégorie.
 *
 * Après : chaque ligne de collection appartient à un compte (`userId`) ; les
 * réglages vivent dans `userSeries` ; chaque série a une catégorie, un statut
 * et un auteur.
 *
 * `adoptLegacyData` confie tout ce qui n'a pas de propriétaire au compte donné.
 * Elle ne supprime aucune donnée de collection, se reconnaît à l'absence des
 * nouveaux champs, et peut donc être relancée sans effet.
 */

export const DEFAULT_CATEGORY = {
  slug: 'pokemon',
  name: 'Pokémon',
  publisher: 'The Pokémon Company',
  icon: '⚡',
  color: '#f5b301',
  description: 'Le jeu de cartes à collectionner Pokémon',
};

const USER_FIELDS = ['tracked', 'trackedAt', 'alias', 'runs', 'runLabels', 'binder', 'theme', 'stats', 'statsAt', 'custom'];

export async function ensureDefaultCategory(actor = null) {
  const now = new Date();
  const signature = actorOf(actor);
  return col.categories().findOneAndUpdate(
    { slug: DEFAULT_CATEGORY.slug },
    {
      $setOnInsert: {
        ...DEFAULT_CATEGORY,
        status: 'published',
        order: 0,
        createdAt: now,
        updatedAt: now,
        createdBy: signature,
        updatedBy: signature,
        publishedAt: now,
        publishedBy: signature,
      },
    },
    { upsert: true, returnDocument: 'after' },
  );
}

/** Ce qui n'a pas encore de propriétaire ni de catégorie. */
export async function legacyDataReport() {
  const noUser = { userId: { $exists: false } };
  const [series, items, batches, favorites, movements, inventories] = await Promise.all([
    col.series().countDocuments({ categoryId: { $exists: false } }),
    col.items().countDocuments(noUser),
    col.batches().countDocuments(noUser),
    col.favorites().countDocuments(noUser),
    col.movements().countDocuments(noUser),
    col.inventories().countDocuments(noUser),
  ]);
  const total = series + items + batches + favorites + movements + inventories;
  return { total, series, items, batches, favorites, movements, inventories };
}

export async function adoptLegacyData(user) {
  const category = await ensureDefaultCategory(user);
  const signature = actorOf(user);
  const userId = user._id;
  const now = new Date();
  const report = await legacyDataReport();

  /* 1. Séries : catégorie, statut, auteur ; les réglages passent au compte. */
  const legacySeries = await col.series().find({ categoryId: { $exists: false } }).toArray();
  for (const s of legacySeries) {
    const ownerId = s.custom ? userId : null;
    await col.userSeries().updateOne(
      { userId, seriesId: s._id },
      {
        $set: {
          tracked: !!s.tracked,
          trackedAt: s.trackedAt ?? null,
          alias: s.alias ?? null,
          runs: s.runs ?? 1,
          runLabels: s.runLabels ?? {},
          binder: s.binder ?? null,
          theme: s.theme ?? null,
          notes: s.notes ?? null,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: s.trackedAt ?? s.createdAt ?? now },
      },
      { upsert: true },
    );

    const unset = Object.fromEntries(USER_FIELDS.map((f) => [f, '']));
    await col.series().updateOne({ _id: s._id }, {
      $set: {
        categoryId: category._id,
        ownerId,
        status: 'published',
        publishedAt: s.createdAt ?? now,
        publishedBy: signature,
        createdBy: signature,
        updatedBy: signature,
        catalogValueEur: s.stats?.catalogValueEur ?? 0,
      },
      $unset: unset,
    });

    await col.cards().updateMany(
      { seriesId: s._id },
      { $set: { categoryId: category._id, ownerId, published: true } },
    );

    await col.items().updateMany(
      { seriesId: s._id, userId: { $exists: false } },
      { $set: { userId, categoryId: category._id, 'card.categoryId': category._id } },
    );
    await col.movements().updateMany(
      { 'out.seriesId': s._id, userId: { $exists: false } },
      { $set: { userId, categoryId: category._id } },
    );
  }

  /* 2. Tout le reste de la collection sans propriétaire. */
  const noUser = { userId: { $exists: false } };
  await col.items().updateMany(noUser, { $set: { userId } });
  await col.batches().updateMany(noUser, { $set: { userId } });
  await col.favorites().updateMany(noUser, { $set: { userId } });
  await col.movements().updateMany(noUser, { $set: { userId } });
  await col.inventories().updateMany(noUser, { $set: { userId } });

  /* 3. Compteurs : catalogue de chaque série, puis ceux du compte. */
  for (const s of legacySeries) await refreshSeriesCatalog(s._id);
  await recomputeUserStats(userId);

  return { ...report, category: category.slug };
}
