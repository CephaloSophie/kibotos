import { col } from '../../../core/database/collections.js';
import { clampInt } from '../../../core/numbers.js';
import { escapeRegex, normalize } from '../../../core/text.js';
import { itemLookup } from '../../cards/domain/itemLookup.js';
import { levelFields, ownershipFields } from '../../collection/domain/ownershipQuery.js';
import { seriesBackImage } from '../../media/services/imageStorage.js';
import { goalCardsMatch, goalStages } from '../../series/domain/goalQuery.js';
import { parseGoalKey } from '../../series/domain/goals.js';
import { parseLevel } from '../../series/domain/levels.js';
import { loadVisibleSeries } from '../../series/services/loadSeries.js';
import { mergeUserState, userStateOf } from '../../series/services/userState.js';
import { binderNav, sheetFor } from '../domain/binderLayout.js';
import { BinderPages, countByStatus, findTarget } from '../domain/binderPages.js';
import { binderAtLevel, normalizeBinder } from '../domain/physicalBinder.js';
import { arrangedFor, leadingBlanks, planPockets, volumeOf } from '../domain/pocketPlan.js';
import { binderGhosts } from './binderGhosts.js';
import { loadBinderEntries, loadOwnership } from './loadBinderPlan.js';

const SERIES_FIELDS = {
  name: 1, setNumber: 1, language: 1, totalCards: 1, catalogValueEur: 1, ownerId: 1, status: 1, imageBaseDir: 1,
  goals: 1, goalCounts: 1,
};

/** Les réglages du classeur : ceux de la requête l'emportent sur ceux enregistrés. */
const layoutOf = (query, saved) => normalizeBinder({
  ...saved,
  ...Object.fromEntries(['rows', 'cols', 'spread', 'transparent'].filter((key) => query[key] !== undefined).map((key) => [key, query[key]])),
});

/** Les pochettes du classeur, et ce qui en est garni au niveau demandé. */
async function loadPages(userId, { seriesId, level, goal, layout }) {
  const { cards, entries } = await loadBinderEntries({ seriesId, goal, binder: layout });
  const { ownedAt, doneAt, quantityOf } = await loadOwnership(userId, { seriesId, level, goal, cards });
  const pageSize = layout.rows * layout.cols;
  return { pages: new BinderPages({ cards, entries, plan: planPockets(entries, arrangedFor(layout, goal)), pageSize, ownedAt, doneAt }), quantityOf };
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
  const pocket = index === undefined ? -1 : pages.pocketOfIndex(index);
  return pocket < 0
    ? { notice: `Aucune carte « ${String(raw).slice(0, 40)} » dans ${goal ? 'cet objectif' : 'cette série'}.` }
    : { found: pages.locate(pocket) };
}

/** `?seek=missing|owned` : la prochaine carte manquante (ou possédée), dans un sens ou l'autre. */
function seekCard(query, page, pages) {
  const owned = query.seek === 'owned';
  const forward = query.dir !== 'prev';
  const pocket = pages.seek({ owned, forward, from: clampInt(query.from, 1, pages.count, page) });
  return pocket < 0
    ? { notice: `Aucune carte ${owned ? 'possédée' : 'manquante'} ${forward ? 'après' : 'avant'} cette page.` }
    : { found: pages.locate(pocket) };
}

/** Les cartes des pages ouvertes, avec ce que le collectionneur en possède. */
async function loadVisibleCards(userId, pages, visible, { level, goal }) {
  const ids = pages.cardIdsOn(visible);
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

/** Une pochette telle que le web la lit : la carte, sa clé de rangement et, s'il a sa place à lui, son tirage. */
function pocketCard(pocket, held) {
  if (!pocket) return null;
  const { card, key, version } = pocket;
  if (!version) return { ...card, pocketKey: key };
  return { ...card, pocketKey: key, printing: version, levelQty: held[key], goalMissing: [] };
}

/** Ce qui s'écarte de l'ordre des numéros : de quoi le montrer, et le remettre. */
function arrangementShown(layout, goal) {
  const { blanks = [], breaks = [], placed = {} } = arrangedFor(layout, goal);
  return { lead: leadingBlanks({ ...layout, blanks }), blanks, breaks, moved: Object.keys(placed).length };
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
 * poursuit, `all` pour toute la série), `spread` (1 ou 2 pages), `rows`, `cols`,
 * `transparent` (par défaut, ceux du classeur enregistré), `page` (page exacte), `level` (quelle fois on fait la série), `find` (aller à
 * la page contenant une carte) et `seek=missing|owned` + `from` + `dir`
 * (sauter à la prochaine carte manquante ou possédée).
 */
export async function viewBinder({ user, query, params }) {
  const userId = user._id;
  const seen = await loadVisibleSeries(params.id, user, { projection: SERIES_FIELDS });
  const series = mergeUserState(seen, await userStateOf(userId, seen._id), userId);

  const level = parseLevel(query.level);
  const layout = layoutOf(query, binderAtLevel(series, level));
  const goal = query.goal === undefined ? series.goal : parseGoalKey(query.goal, series);
  const pageSize = layout.rows * layout.cols;
  const shown = { seriesId: series._id, level, goal, layout };
  const { pages, quantityOf } = await loadPages(userId, shown);

  let page = clampInt(query.page, 1, pages.count, 1);
  let { found = null, notice = null } = query.find ? await findCard(query.find, shown, pages) : {};
  if (!found && ['missing', 'owned'].includes(query.seek)) {
    const sought = seekCard(query, page, pages);
    found = sought.found ?? null;
    notice = sought.notice ?? notice;
  }
  if (found) page = found.page;

  const sheet = sheetFor(page, pages.count, layout.spread, pages.volumePages);
  const visible = sheet.slots.filter((side) => side.page).map((side) => side.page);
  const cardById = await loadVisibleCards(userId, pages, visible, shown);
  const contentOf = (n) => pages.contentOf(n, cardById);
  const cardsOf = (n) => contentOf(n).map((pocket, slot) => pocketCard(pocket, {
    [pocket?.key]: pocket?.version ? quantityOf(pages.entryAt((n - 1) * pageSize + slot)) : 0,
  }));
  const ghosts = layout.transparent ? await binderGhosts({ pages, visible, layout, quantityOf }) : null;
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
      : { page: side.page, cards: cardsOf(side.page), ghosts: ghostsOf(side.page) })),
    nav: binderNav(layout.spread, page, sheet.anchor, pages.count, pages.volumePages),
    arrangement: arrangementShown(layout, goal),
    volumes: pages.volumes,
    volumePages: pages.volumePages,
    volume: volumeOf(page, pages.volumePages),
    found,
    notice,
    pageMap,
    pageStats: countByStatus(pageMap),
  };
}
