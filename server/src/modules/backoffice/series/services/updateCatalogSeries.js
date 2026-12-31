import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, audit, diff } from '../../../audit/services/audit.js';
import { assertCanEditSeries } from '../../../review/domain/editRights.js';
import { parseBooster } from '../../../series/domain/booster.js';
import { refreshSeriesCatalog } from '../../../series/services/catalogStats.js';
import { readGoals } from '../../../series/services/seriesGoals.js';
import { rightsOn } from '../domain/seriesRights.js';
import { loadSeries } from './loadCatalogSeries.js';
import { publishedCategoryId } from './publishedCategoryId.js';

export async function updateCatalogSeries({ user, params, body }) {
  const series = await loadSeries(params.id);
  assertCanEditSeries(user, series);

  const b = body ?? {};
  const next = {};
  if (b.name !== undefined) {
    next.name = String(b.name).trim().slice(0, 120);
    if (!next.name) throw new HttpError(400, 'Le nom ne peut pas être vide');
  }
  if (b.code !== undefined) next.code = String(b.code).trim().toUpperCase().slice(0, 16) || series.setNumber;
  if (b.setNumber !== undefined) {
    next.setNumber = String(b.setNumber).trim();
    if (!/^[A-Za-z0-9_-]{1,16}$/.test(next.setNumber)) throw new HttpError(400, 'Code de série invalide');
  }
  if (b.language !== undefined) next.language = String(b.language).toUpperCase().slice(0, 5) || 'FR';
  if (b.categoryId !== undefined) next.categoryId = await publishedCategoryId(b.categoryId);
  if (b.releaseDate !== undefined) {
    const d = b.releaseDate ? new Date(b.releaseDate) : null;
    next.releaseDate = d && !Number.isNaN(d.getTime()) ? d : null;
  }
  if (b.printedTotal !== undefined) next.printedTotal = Math.max(0, Number.parseInt(b.printedTotal, 10) || 0);
  // Le booster : combien de cartes un lot d'ajout accepte pour cette série (null : 50, répétitions non comptées).
  if (b.booster !== undefined) next.booster = parseBooster(b.booster);
  // Les objectifs : quelles cartes font le set principal, le master set, le master ultra set.
  if (b.goals !== undefined) next.goals = await readGoals(b.goals, series._id);
  for (const f of ['source', 'priceSource', 'notes']) {
    if (b[f] !== undefined) next[f] = b[f] ? String(b[f]).slice(0, f === 'notes' ? 2000 : 300) : null;
  }

  const key = {
    ownerId: null,
    categoryId: next.categoryId ?? series.categoryId,
    setNumber: next.setNumber ?? series.setNumber,
    language: next.language ?? series.language,
  };
  const clash = await col.series().findOne({ ...key, _id: { $ne: series._id } }, { projection: { _id: 1 } });
  if (clash) throw new HttpError(409, 'Une autre série a déjà ce code, cette langue et cette catégorie');

  const changes = diff(series, { ...series, ...next }, SERIES_FIELDS);
  if (!changes.length) return { ...series, rights: rightsOn(user, series) };

  const now = new Date();
  const signature = actorOf(user);
  await col.series().updateOne({ _id: series._id }, { $set: { ...next, updatedAt: now, updatedBy: signature } });

  // Ce que les cartes et les collections recopient de la série suit.
  const mirrored = changes.some((c) => ['name', 'code', 'setNumber', 'language', 'categoryId'].includes(c.field));
  if (mirrored) {
    const fresh = { ...series, ...next };
    await col.cards().updateMany({ seriesId: series._id }, {
      $set: {
        seriesName: fresh.name, seriesCode: fresh.code, setNumber: fresh.setNumber,
        language: fresh.language, categoryId: fresh.categoryId,
      },
    });
    await col.items().updateMany({ seriesId: series._id }, {
      $set: {
        categoryId: fresh.categoryId, setNumber: fresh.setNumber,
        'card.seriesName': fresh.name, 'card.seriesCode': fresh.code,
        'card.setNumber': fresh.setNumber, 'card.categoryId': fresh.categoryId,
      },
    });
    await col.movements().updateMany({ 'out.seriesId': series._id }, { $set: { categoryId: fresh.categoryId } });
  }
  if (mirrored || changes.some((c) => c.field === 'goals')) await refreshSeriesCatalog(series._id);

  await audit(user, 'series.update', { type: 'series', id: series._id, label: next.name ?? series.name }, { changes });
  const fresh = await col.series().findOne({ _id: series._id });
  return { ...fresh, rights: rightsOn(user, fresh) };
}

const SERIES_FIELDS = ['name', 'code', 'setNumber', 'language', 'categoryId', 'releaseDate', 'printedTotal', 'booster', 'goals', 'source', 'priceSource', 'notes'];
