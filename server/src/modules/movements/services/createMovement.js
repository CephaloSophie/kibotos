import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { round2 } from '../../../core/numbers.js';
import { cardSnapshot } from '../../cards/domain/cardSnapshot.js';
import { exportedPrintings } from '../../collection/domain/printings.js';
import { addCopies, loadCard, removeCopies, toDate } from '../../collection/services/copies.js';
import { refreshUserSeriesStatsMany } from '../../series/services/userStats.js';
import { KINDS } from '../domain/kinds.js';

/**
 * Enregistre un mouvement et l'applique à la collection.
 *
 * Corps attendu : `kind`, `outCardId`, `inCardId` (échange), `quantity`,
 * `person`, `place`, `note`, `priceEur` (vente), `at` (sinon maintenant).
 */
export async function createMovement({ user, body }) {
  const kind = String(body?.kind ?? '').trim();
  if (!KINDS[kind]) {
    throw new HttpError(400, `Type de mouvement inconnu — attendu : ${Object.keys(KINDS).join(', ')}`);
  }

  const userId = user._id;
  const quantity = Math.max(1, Math.min(99, Number.parseInt(body?.quantity, 10) || 1));
  const outCard = await loadCard(body?.outCardId, user);

  let inCard = null;
  if (KINDS[kind].needsIn) {
    if (!body?.inCardId) throw new HttpError(400, 'Précisez la carte reçue en échange');
    inCard = await loadCard(body.inCardId, user);
    if (String(inCard._id) === String(outCard._id)) {
      throw new HttpError(400, 'La carte cédée et la carte reçue sont la même');
    }
  }

  let priceEur = null;
  if (kind === 'sale') {
    const raw = body?.priceEur;
    priceEur = raw === undefined || raw === null || raw === '' ? DEFAULT_SALE_PRICE : Number(raw);
    if (!Number.isFinite(priceEur) || priceEur < 0) throw new HttpError(400, 'Prix de vente invalide');
    priceEur = round2(priceEur);
  }

  const at = toDate(body?.at);
  const doc = {
    userId,
    categoryId: outCard.categoryId ?? null,
    kind,
    at,
    out: side(outCard, quantity),
    in: inCard ? side(inCard, quantity) : null,
    person: trim(body?.person, 120),
    place: trim(body?.place, 120),
    note: trim(body?.note, 600),
    priceEur,
    cancelled: false,
    createdAt: new Date(),
  };

  const { insertedId } = await col.movements().insertOne(doc);

  // On retire d'abord : si la collection ne suit pas, rien n'a été ajouté.
  try {
    const { removed } = await removeCopies(userId, outCard._id, quantity);
    // Les tirages partis, pour qu'une annulation rende la reverse et pas une carte ordinaire.
    const { versions } = exportedPrintings(removed);
    if (versions) {
      doc.out.versions = versions;
      await col.movements().updateOne({ _id: insertedId, userId }, { $set: { 'out.versions': versions } });
    }
  } catch (err) {
    await col.movements().deleteOne({ _id: insertedId, userId });
    throw err;
  }

  if (inCard) {
    await addCopies(userId, inCard, quantity, { acquiredAt: at, movementId: insertedId });
  }

  await refreshUserSeriesStatsMany(userId, [outCard.seriesId, inCard?.seriesId].filter(Boolean));
  return { ...doc, _id: insertedId };
}

/** Prix de vente par défaut, quand on ne le précise pas. */
const DEFAULT_SALE_PRICE = 0.1;

const trim = (value, max = 160) => {
  const text = String(value ?? '').trim();
  return text ? text.slice(0, max) : null;
};

const side = (card, quantity) => ({
  cardId: card._id,
  seriesId: card.seriesId,
  setNumber: card.setNumber,
  quantity,
  card: cardSnapshot(card),
});
