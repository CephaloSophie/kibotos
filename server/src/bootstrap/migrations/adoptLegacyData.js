import { col } from '../../core/database/collections.js';
import { actorOf } from '../../modules/audit/services/audit.js';
import { ensureDefaultCategory } from '../../modules/categories/services/ensureDefaultCategory.js';
import { refreshSeriesCatalog } from '../../modules/series/services/catalogStats.js';
import { recomputeUserStats } from '../../modules/series/services/userStats.js';

const USER_FIELDS = ['tracked', 'trackedAt', 'alias', 'runs', 'runLabels', 'binder', 'theme', 'stats', 'statsAt', 'custom'];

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
