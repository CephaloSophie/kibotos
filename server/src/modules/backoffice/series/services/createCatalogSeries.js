import { ObjectId } from 'mongodb';
import { col } from '../../../../core/database/collections.js';
import { HttpError } from '../../../../core/http/HttpError.js';
import { actorOf, audit } from '../../../audit/services/audit.js';
import { imageBaseDirFor } from '../../../media/services/imageStorage.js';
import { parseBooster } from '../../../series/domain/booster.js';
import { parseGoals } from '../../../series/domain/goals.js';
import { rightsOn } from '../domain/seriesRights.js';
import { publishedCategoryId } from './publishedCategoryId.js';

export async function createCatalogSeries({ user, body }) {
  const categoryId = await publishedCategoryId(body?.categoryId);
  const name = String(body?.name ?? '').trim().slice(0, 120);
  if (!name) throw new HttpError(400, 'Donnez un nom à la série');
  const setNumber = String(body?.setNumber ?? '').trim();
  if (!/^[A-Za-z0-9_-]{1,16}$/.test(setNumber)) {
    throw new HttpError(400, 'Le code de série doit être court et alphanumérique (ex. « 103 », « OP01 »)');
  }
  const language = String(body?.language ?? 'FR').toUpperCase().slice(0, 5);
  if (await col.series().findOne({ ownerId: null, categoryId, setNumber, language }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `La série « ${setNumber} » (${language}) existe déjà dans cette catégorie`);
  }

  const now = new Date();
  const signature = actorOf(user);
  const _id = new ObjectId();
  const doc = {
    _id,
    ownerId: null,
    categoryId,
    setNumber,
    language,
    code: String(body?.code ?? setNumber).toUpperCase().slice(0, 16),
    name,
    status: 'draft',
    printedTotal: Number(body?.printedTotal) || 0,
    booster: body?.booster !== undefined ? parseBooster(body.booster) : null,
    goals: body?.goals !== undefined ? parseGoals(body.goals) : [],
    totalCards: 0,
    catalogValueEur: 0,
    releaseDate: body?.releaseDate ? new Date(body.releaseDate) : null,
    logo: null,
    imageBaseDir: imageBaseDirFor({ ownerId: null, seriesId: _id }),
    priceSource: body?.priceSource ? String(body.priceSource).slice(0, 120) : null,
    pricesUpdatedAt: null,
    source: body?.source ? String(body.source).slice(0, 300) : null,
    notes: body?.notes ? String(body.notes).slice(0, 2000) : null,
    createdAt: now,
    updatedAt: now,
    createdBy: signature,
    updatedBy: signature,
  };
  if (doc.releaseDate && Number.isNaN(doc.releaseDate.getTime())) doc.releaseDate = null;

  await col.series().insertOne(doc);
  await audit(user, 'series.create', { type: 'series', id: _id, label: name });
  return { ...doc, rights: rightsOn(user, doc) };
}
