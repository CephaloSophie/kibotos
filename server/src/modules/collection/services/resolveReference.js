import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { escapeRegex, normalize } from '../../../core/text.js';
import { parseCardRef } from '../../cards/domain/cardReference.js';
import { visibleCardsFilter, visibleSeriesFilter } from '../../series/domain/visibility.js';
import { seriesForReference } from './seriesForReference.js';
import { withOwnership } from './withOwnership.js';

const candidate = (s) => ({
  _id: s._id, name: s.name, setNumber: s.setNumber, code: s.code, language: s.language, tracked: !!s.tracked,
});

async function cardsNamed(name, { userId, categoryId }, seriesId) {
  const rx = new RegExp(escapeRegex(normalize(name)), 'i');
  const within = seriesId ? { seriesId } : categoryId ? { categoryId } : {};
  const cards = await col.cards().find({ $and: [visibleCardsFilter(userId), { searchName: rx }], ...within })
    .sort({ setNumber: 1, index: 1, _id: 1 }).limit(12).toArray();
  if (!cards.length) throw new HttpError(404, `Aucune carte « ${name} »`);
  return cards;
}

async function cardAt(index, seriesId, userId) {
  const card = await col.cards().findOne({ $and: [visibleCardsFilter(userId), { seriesId, index }] });
  if (card) return card;
  const series = await col.series().findOne({ ...visibleSeriesFilter(userId), _id: seriesId }, { projection: { name: 1, totalCards: 1 } });
  throw new HttpError(404, `Carte n°${index} absente de « ${series?.name ?? 'cette série'} » (${series?.totalCards ?? '?'} cartes)`);
}

/**
 * GET /api/collection/resolve?ref=51/103[&seriesId=...]
 * Accepte « 51/103 », « 51 » (avec série en contexte), « DLR-51 » ou un nom.
 */
export async function resolveReference({ scope, query }) {
  const { userId } = scope;
  const parsed = parseCardRef(query.ref);
  if (parsed.kind === 'empty') throw new HttpError(400, 'Référence vide');
  let seriesId = query.seriesId ? oid(query.seriesId, 'série') : null;

  if (parsed.kind === 'ref' || parsed.kind === 'code') {
    const found = await seriesForReference(parsed.kind === 'ref' ? parsed.setToken : parsed.code, scope, seriesId);
    if (found.candidates.length) {
      return { ambiguous: true, index: parsed.index, seriesCandidates: found.candidates.map(candidate) };
    }
    seriesId = found.seriesId;
  }
  if (parsed.kind === 'index' && !seriesId) {
    throw new HttpError(400, 'Précisez la série : « 51/103 » ou choisissez une série', { needSeries: true });
  }

  const cards = parsed.kind === 'name'
    ? await cardsNamed(parsed.name, scope, seriesId)
    : [await cardAt(parsed.index, seriesId, userId)];
  const data = await withOwnership(cards, userId);
  return data.length === 1 ? { card: data[0] } : { multiple: true, cards: data };
}
