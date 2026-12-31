import { ObjectId } from 'mongodb';
import { config } from '../../../core/config/config.js';
import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { actorOf } from '../../audit/services/audit.js';
import { parseTheme } from '../../binders/domain/theme.js';
import { binderLimitMessage, binderRoom } from '../../binders/services/binderQuota.js';
import { publishedCategory } from '../../categories/services/publishedCategory.js';
import { imageBaseDirFor } from '../../media/services/imageStorage.js';
import { setUserState } from './setUserState.js';
import { mergeUserState } from './userState.js';
import { refreshUserSeriesStats } from './userStats.js';

/**
 * Crée une série privée vide, à remplir de cartes libres. Son nom est libre —
 * c'est vous qui le définissez, et lui seul est renommable. Elle n'est visible
 * que de vous.
 */
export async function createPrivateSeries({ user, scope, body }) {
  const name = String(body?.name ?? '').trim();
  if (!name) throw new HttpError(400, 'Donnez un nom à votre série');
  const ownerId = user._id;
  const categoryId = await publishedCategory(body?.categoryId, scope.categoryId ?? user.categoryIds?.[0]);

  if (await col.series().countDocuments({ ownerId }) >= config.maxPrivateSeries()) {
    throw new HttpError(409, `Limite de ${config.maxPrivateSeries()} séries privées atteinte`);
  }

  const language = String(body?.language ?? 'FR').toUpperCase().slice(0, 5);
  let setNumber = String(body?.setNumber ?? '').trim().toUpperCase();

  if (setNumber && !/^[A-Za-z0-9_-]{1,16}$/.test(setNumber)) {
    throw new HttpError(400, 'Le code de série doit être court et alphanumérique (ex. « PERSO1 »)');
  }
  const key = { ownerId, categoryId, language };
  if (!setNumber) {
    const used = new Set(await col.series().distinct('setNumber', { ...key, setNumber: /^PERSO\d+$/ }));
    for (let i = 1; i <= 999; i += 1) {
      if (!used.has(`PERSO${i}`)) { setNumber = `PERSO${i}`; break; }
    }
  }
  if (!setNumber) throw new HttpError(409, 'Trop de séries personnelles — donnez un code explicite');
  if (await col.series().findOne({ ...key, setNumber }, { projection: { _id: 1 } })) {
    throw new HttpError(409, `Le code « ${setNumber} » est déjà utilisé`);
  }

  const now = new Date();
  const _id = new ObjectId();
  const signature = actorOf(user);
  const doc = {
    _id,
    ...key,
    setNumber,
    code: setNumber,
    name: name.slice(0, 120),
    status: 'published',
    printedTotal: 0,
    totalCards: 0,
    catalogValueEur: 0,
    releaseDate: null,
    logo: null,
    imageBaseDir: imageBaseDirFor({ ownerId, seriesId: _id }),
    priceSource: null,
    pricesUpdatedAt: null,
    source: 'Création personnelle',
    notes: String(body?.notes ?? '').slice(0, 2000) || null,
    createdAt: now,
    updatedAt: now,
    createdBy: signature,
    updatedBy: signature,
    publishedAt: now,
    publishedBy: signature,
  };

  const theme = body?.theme !== undefined ? parseTheme(body.theme) : null;
  // Une série personnelle sert d'abord à ranger une carte : sans classeur libre,
  // elle est créée quand même, mais pas suivie.
  const room = await binderRoom(user, _id, { tracked: true });
  await col.series().insertOne(doc);
  const state = await setUserState(ownerId, doc, {
    tracked: room.ok,
    trackedAt: room.ok ? now : null,
    theme,
  });
  await refreshUserSeriesStats(ownerId, _id);
  return { ...mergeUserState(doc, state, ownerId), ...(room.ok ? {} : { warning: binderLimitMessage(room) }) };
}
