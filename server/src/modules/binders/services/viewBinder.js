import { col } from '../../../core/database/collections.js';
import { clampInt } from '../../../core/numbers.js';
import { escapeRegex, normalize } from '../../../core/text.js';
import { itemLookup } from '../../cards/domain/itemLookup.js';
import { levelFields, ownershipFields } from '../../collection/domain/ownershipQuery.js';
import { countPrintings } from '../../collection/domain/printings.js';
import { seriesBackImage } from '../../media/services/imageStorage.js';
import { goalCardsMatch, goalStages } from '../../series/domain/goalQuery.js';
import { parseGoalKey } from '../../series/domain/goals.js';
import { parseLevel } from '../../series/domain/levels.js';
import { loadVisibleSeries } from '../../series/services/loadSeries.js';
import { mergeUserState, userStateOf } from '../../series/services/userState.js';
import { normalizeBinder, sheetFor } from '../domain/binderLayout.js';
import { BinderPages, binderNav, countByStatus, findTarget } from '../domain/binderPages.js';
import { binderGhosts } from './binderGhosts.js';

const SERIES_FIELDS = {
  name: 1, setNumber: 1, language: 1, totalCards: 1, catalogValueEur: 1, ownerId: 1, status: 1, imageBaseDir: 1,
  goals: 1, goalCounts: 1,
};

/** Les réglages du classeur : ceux de la requête l'emportent sur ceux enregistrés. */
const layoutOf = (query, saved) => normalizeBinder({
  rows: query.rows ?? saved?.rows,
  cols: query.cols ?? saved?.cols,
  spread: query.spread ?? saved?.spread,
  transparent: query.transparent ?? saved?.transparent,
});

/** Le collectionneur tient-il tous les tirages que l'objectif demande de cette carte ? */
function hasPrintings(card, goal, item) {
  const asked = card.goals.find((g) => g.k === goal)?.v ?? [];
  const mine = countPrintings(item.copies, card.versions);
  return asked.every((version) => mine[version]);
}

/** Les cartes rangées, dans l'ordre des numéros, et ce qui en est possédé au niveau demandé. */
async function loadPages(userId, { seriesId, level, goal, pageSize }) {
  const [cards, items] = await Promise.all([
    col.cards().find({ seriesId, ...goalCardsMatch(goal) }).project({ index: 1, number: 1, ...(goal ? { versions: 1, goals: 1 } : {}) })
      .sort({ index: 1 }).limit(20000).toArray(),
    col.items().find({ userId, seriesId }, { projection: { cardId: 1, quantity: 1, ...(goal ? { 'copies.version': 1 } : {}) } }).toArray(),
  ]);
  // La possession de toute la série, pas des seules pages affichées : la carte des
  // pages, le saut vers une manquante et la vue au travers en ont besoin.
  const held = new Map(items.map((item) => [String(item.cardId), item]));
  const quantityOf = (cardId) => held.get(String(cardId))?.quantity ?? 0;
  const ownedAt = (position) => (cards[position] ? quantityOf(cards[position]._id) >= level : false);
  // Au-delà du premier classeur, un tirage n'est rangé nulle part : la carte compte une fois.
  const doneAt = goal && level === 1
    ? (position) => ownedAt(position) && hasPrintings(cards[position], goal, held.get(String(cards[position]._id)))
    : ownedAt;
  return { pages: new BinderPages(cards, pageSize, ownedAt, doneAt), quantityOf };
}

/** `?find=` : la page d'une carte précise, par son numéro ou son nom. */
async function findCard(raw, { seriesId, goal }, pages) {
  let { index, name } = findTarget(raw);
  if (name) {
    const hit = await col.cards().findOne(
      { seriesId, ...goalCardsMatch(goal), searchName: new RegExp(escapeRegex(normalize(name)), 'i') },
      { projection: { index: 1 } },
    );
    index = hit?.index;
  }
  const position = index === undefined ? -1 : pages.positionOfIndex(index);
  return position < 0
    ? { notice: `Aucune carte « ${String(raw).slice(0, 40)} » dans ${goal ? 'cet objectif' : 'cette série'}.` }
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
async function loadVisibleCards(userId, pages, visible, { level, goal }) {
  const start = (Math.min(...visible) - 1) * pages.pageSize;
  const ids = pages.cards.slice(start, Math.max(...visible) * pages.pageSize).map((card) => card._id);
  if (!ids.length) return new Map();
  const cards = await col.cards().aggregate([
    { $match: { _id: { $in: ids } } },
    itemLookup(userId, { quantity: 1, tags: 1, favoriteIds: 1, firstAcquiredAt: 1, lastAcquiredAt: 1, 'copies.version': 1 }),
    { $addFields: { item: { $first: '$item' } } },
    { $addFields: ownershipFields },
    { $addFields: levelFields(level) },
    ...goalStages(goal, level),
    { $project: { item: 0, copies: 0, illustratorSearch: 0, goalVersions: 0, goalHeld: 0 } },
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
  goals: series.goals,
});

/**
 * Une série présentée comme un classeur.
 *
 * Paramètres : `goal` (l'objectif dont on range les cartes : le classeur d'un
 * set principal n'a que ses pochettes ; par défaut celui que le collectionneur
 * poursuit, `all` pour toute la série), `rows`/`cols` (format des pochettes),
 * `spread` (1 ou 2 pages),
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
  const goal = query.goal === undefined ? series.goal : parseGoalKey(query.goal, series);
  const pageSize = layout.rows * layout.cols;
  const shown = { seriesId: series._id, level, goal, pageSize };
  const { pages, quantityOf } = await loadPages(userId, shown);

  let page = clampInt(query.page, 1, pages.count, 1);
  let { found = null, notice = null } = query.find ? await findCard(query.find, shown, pages) : {};
  if (!found && ['missing', 'owned'].includes(query.seek)) {
    const sought = seekCard(query, page, pages);
    found = sought.found ?? null;
    notice = sought.notice ?? notice;
  }
  if (found) page = found.page;

  const sheet = sheetFor(page, pages.count, layout.spread);
  const visible = sheet.slots.filter((side) => side.page).map((side) => side.page);
  const cardById = await loadVisibleCards(userId, pages, visible, shown);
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
    goal,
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
