import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';

export async function createFavorite({ user, body }) {
  const userId = user._id;
  const name = String(body?.name ?? '').trim().slice(0, 60);
  if (!name) throw new HttpError(400, 'Nom requis');
  if (await col.favorites().findOne({ userId, name })) throw new HttpError(409, `« ${name} » existe déjà`);

  const count = await col.favorites().countDocuments({ userId });
  if (count >= MAX_LISTS) throw new HttpError(409, `${MAX_LISTS} listes de favoris au plus`);
  const doc = {
    userId,
    name,
    color: /^#[0-9a-f]{6}$/i.test(body?.color ?? '') ? body.color : PALETTE[count % PALETTE.length],
    emoji: body?.emoji ? String(body.emoji).slice(0, 4) : '★',
    order: count,
    createdAt: new Date(),
  };
  const { insertedId } = await col.favorites().insertOne(doc);
  return { _id: insertedId, ...doc, cards: 0, copies: 0, valueEur: 0 };
}

const PALETTE = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#eab308'];
const MAX_LISTS = 100;
