import { col } from '../../../core/database/collections.js';
import { pageMeta, pagination } from '../../../core/http/pagination.js';
import { escapeRegex } from '../../../core/text.js';
import { binderOf, SERIES_FIELDS, stateMatch } from '../domain/binderShare.js';

/**
 * Une ligne par série : possédée ou pas, connue ou pas, ce qu'elle range en
 * classeur et ce qui dort à côté.
 */
export async function inventorySeries(request) {
  const page = pagination(request.query, { defaultLimit: 25, maxLimit: 200 });
  const filter = stateMatch(request);

  if (request.query.q) {
    const rx = new RegExp(escapeRegex(String(request.query.q)), 'i');
    filter.$or = [{ name: rx }, { setNumber: rx }, { code: rx }, { alias: rx }];
  }
  if (request.query.tracked === 'true') filter.tracked = true;
  if (request.query.tracked === 'false') filter.tracked = { $ne: true };
  if (request.query.known === 'true') filter.custom = { $ne: true };
  if (request.query.known === 'false') filter.custom = true;
  if (request.query.owned === 'true') filter['stats.ownedDistinct'] = { $gt: 0 };
  if (request.query.owned === 'false') filter['stats.ownedDistinct'] = { $in: [0, null] };

  const sortMap = {
    name: { name: 1 },
    owned: { 'stats.ownedQty': -1, name: 1 },
    completion: { 'stats.completion': -1, name: 1 },
    value: { 'stats.valueEur': -1, name: 1 },
    missing: { 'stats.missing': -1, name: 1 },
  };
  const sort = sortMap[request.query.sort] ?? { tracked: -1, name: 1 };

  const [rows, total] = await Promise.all([
    col.userSeries().find(filter, { projection: SERIES_FIELDS })
      .sort(sort).skip(page.skip).limit(page.limit).toArray(),
    col.userSeries().countDocuments(filter),
  ]);

  const data = rows.map((s) => {
    const st = s.stats ?? {};
    const b = binderOf(s);
    return {
      _id: s.seriesId,
      name: s.name,
      alias: s.alias ?? null,
      setNumber: s.setNumber,
      language: s.language,
      totalCards: s.totalCards ?? 0,
      tracked: !!s.tracked,
      known: !s.custom,
      runs: b.runs,
      owned: st.ownedDistinct ?? 0,
      copies: st.ownedQty ?? 0,
      singles: st.singles ?? 0,
      duplicatedCards: st.duplicatedCards ?? 0,
      duplicatedCopies: st.duplicatedCopies ?? 0,
      missing: st.missing ?? Math.max(0, (s.totalCards ?? 0) - (st.ownedDistinct ?? 0)),
      completion: st.completion ?? 0,
      binderCopies: b.copies,
      binderCapacity: b.capacity,
      binderMissing: Math.max(0, b.capacity - b.copies),
      extras: b.extras,
      valueEur: st.valueEur ?? 0,
      binderValueEur: b.value,
      extrasValueEur: b.extrasValue,
      catalogValueEur: st.catalogValueEur ?? 0,
    };
  });

  return { data, meta: pageMeta(page, total) };
}
