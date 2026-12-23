import { col } from '../../../core/database/collections.js';
import { clampInt } from '../../../core/numbers.js';
import { escapeRegex, normalize } from '../../../core/text.js';
import { itemLookup } from '../../cards/domain/itemLookup.js';
import { levelFields, ownershipFields } from '../../collection/domain/ownershipQuery.js';
import { seriesBackImage } from '../../media/services/imageStorage.js';
import { parseLevel } from '../../series/domain/levels.js';
import { loadVisibleSeries } from '../../series/services/loadSeries.js';
import { mergeUserState, userStateOf } from '../../series/services/userState.js';
import { normalizeBinder, sheetFor } from '../domain/binderLayout.js';
import { BinderPages, binderNav, countByStatus, findTarget } from '../domain/binderPages.js';
import { binderGhosts } from './binderGhosts.js';

const SERIES_FIELDS = {
  name: 1, setNumber: 1, language: 1, totalCards: 1, catalogValueEur: 1, ownerId: 1, status: 1, imageBaseDir: 1,
};

/** Les réglages du classeur : ceux de la requête l'emportent sur ceux enregistrés. */
const layoutOf = (query, saved) => normalizeBinder({
  rows: query.rows ?? saved?.rows,
  cols: query.cols ?? saved?.cols,
  spread: query.spread ?? saved?.spread,
  transparent: query.transparent ?? saved?.transparent,
});

/** Toute la série dans l'ordre des numéros, et ce qui en est possédé au niveau demandé. */
async function loadPages(userId, seriesId, level, pageSize) {
  const [cards, items] = await Promise.all([
    col.cards().find({ seriesId }).project({ index: 1, number: 1 }).sort({ index: 1 }).limit(20000).toArray(),
    col.items().find({ userId, seriesId }, { projection: { cardId: 1, quantity: 1 } }).toArray(),
  ]);
  // La possession de toute la série, pas des seules pages affichées : la carte des
  // pages, le saut vers une manquante et la vue au travers en ont besoin.
  const quantities = new Map(items.map((item) => [String(item.cardId), item.quantity]));
  const quantityOf = (cardId) => quantities.get(String(cardId)) ?? 0;
  const ownedAt = (position) => (cards[position] ? quantityOf(cards[position]._id) >= level : false);
  return { pages: new BinderPages(cards, pageSize, ownedAt), quantityOf };
}

/** `?find=` : la page d'une carte précise, par son numéro ou son nom. */
async function findCard(raw, seriesId, pages) {
  let { index, name } = findTarget(raw);
  if (name) {
    const hit = await col.cards().findOne(
      { seriesId, searchName: new RegExp(escapeRegex(normalize(name)), 'i') },
      { projection: { index: 1 } },
    );
    index = hit?.index;
  }
  const position = index === undefined ? -1 : pages.positionOfIndex(index);
  return position < 0
    ? { notice: `Aucune carte « ${String(raw).slice(0, 40)} » dans cette série.` }
    : { found: pages.locate(position) };
}

/** `?seek=missing|owned` : la prochaine carte manquante (ou possédée), dans un sens ou l'autre. */
function seekCard(query, page, pages) {
  const owned = query.seek === 'owned';
  const forward = query.dir !== 'prev';
  const position = pages.seek({ owned, forward, from: clampInt(query.from, 1, pages.count, page) });
  return position < 0
    ? { notice: `Aucune carte ${owned ? 'possédée' : 'manquante'} ${forward ? 'après' : 'avant'} cette page.` }
    : { found: pages.locate(position) };
}

/** Les cartes des pages ouvertes, avec ce que le collectionneur en possède. */
async function loadVisibleCards(userId, pages, visible, level) {
  const start = (Math.min(...visible) - 1) * pages.pageSize;
  const ids = pages.cards.slice(start, Math.max(...visible) * pages.pageSize).map((card) => card._id);
  if (!ids.length) return new Map();
  const cards = await col.cards().aggregate([
    { $match: { _id: { $in: ids } } },
    itemLookup(userId, { quantity: 1, tags: 1, favoriteIds: 1, firstAcquiredAt: 1, lastAcquiredAt: 1 }),
    { $addFields: { item: { $first: '$item' } } },
    { $addFields: ownershipFields },
    { $addFields: levelFields(level) },
    { $project: { item: 0, illustratorSearch: 0 } },
  ]).toArray();
  return new Map(cards.map((card) => [String(card._id), card]));
}

const seriesHeader = (series, total) => ({
  _id: series._id,
  name: series.name,
  alias: series.alias ?? null,
  setNumber: series.setNumber,
  totalCards: series.totalCards ?? total,
  runs: series.runs ?? 1,
  runLabels: series.runLabels ?? {},
  backImage: seriesBackImage(series),
  theme: series.theme ?? null,
});

/**
 * Une série présentée comme un classeur.
 *
 * Paramètres : `rows`/`cols` (format des pochettes), `spread` (1 ou 2 pages),
 * `page` (page exacte), `level` (quelle fois on fait la série), `find` (aller à
 * la page contenant une carte) et `seek=missing|owned` + `from` + `dir`
 * (sauter à la prochaine carte manquante ou possédée).
 */
export async function viewBinder({ user, query, params }) {
  const userId = user._id;
  const seen = await loadVisibleSeries(params.id, user, { projection: SERIES_FIELDS });
  const series = mergeUserState(seen, await userStateOf(userId, seen._id), userId);

  const layout = layoutOf(query, series.binder);
  const level = parseLevel(query.level);
  const pageSize = layout.rows * layout.cols;
  const { pages, quantityOf } = await loadPages(userId, series._id, level, pageSize);

  let page = clampInt(query.page, 1, pages.count, 1);
  let { found = null, notice = null } = query.find ? await findCard(query.find, series._id, pages) : {};
  if (!found && ['missing', 'owned'].includes(query.seek)) {
    const sought = seekCard(query, page, pages);
    found = sought.found ?? null;
    notice = sought.notice ?? notice;
  }
  if (found) page = found.page;

  const sheet = sheetFor(page, pages.count, layout.spread);
  const visible = sheet.slots.filter((side) => side.page).map((side) => side.page);
  const cardById = await loadVisibleCards(userId, pages, visible, level);
  const contentOf = (n) => pages.contentOf(n, cardById);
  const ghosts = layout.transparent ? await binderGhosts({ pages, visible, contentOf, layout, quantityOf }) : null;
  const ghostsOf = (n) => (ghosts?.size
    ? Array.from({ length: pageSize }, (_, slot) => ghosts.get(`${n}:${slot}`) ?? null)
    : null);

  const pageMap = pages.map();
  return {
    series: seriesHeader(series, pages.total),
    layout,
    level,
    pageSize,
    pages: pages.count,
    total: pages.total,
    page,
    firstVisible: Math.min(...visible),
    lastVisible: Math.max(...visible),
    slots: sheet.slots.map((side) => (side.cover
      ? { cover: side.cover }
      : { page: side.page, cards: contentOf(side.page), ghosts: ghostsOf(side.page) })),
    nav: binderNav(layout.spread, page, sheet.anchor, pages.count),
    found,
    notice,
    pageMap,
    pageStats: countByStatus(pageMap),
  };
}
