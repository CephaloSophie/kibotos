import { col } from './db.js';
import { HttpError } from './lib.js';

/**
 * Objectifs d'une série : ce que « la finir » veut dire.
 *
 * Une même série se collectionne de trois façons — le set principal, le master
 * set, le master ultra set. L'administration dit, série par série, lesquelles
 * existent et **quelles cartes** chacune demande :
 *
 *   series.goals = [{ key, cards, versions, note }]
 *
 * - `cards`    : « * » (toute la série) ou des positions, « 1-103, 141 » ;
 * - `versions` : `null` — une carte compte une fois, quel que soit son tirage ;
 *                une liste (« Standard », « Reverse ») — chacun de ces tirages
 *                est à réunir, pour les cartes qui l'ont ;
 *                « * » — tous les tirages de la carte.
 *
 * Sans objectif réglé, rien ne change : la série se compte entière, une carte
 * différente = un point, comme partout (CLAUDE.md, section 5).
 *
 * L'appartenance est recopiée sur chaque carte (`cards.goals`) et dans
 * l'instantané des collections (`items.card.goals`) : la progression se calcule
 * alors sans jointure, et une liste se filtre sur un objectif par un `$match`.
 */

export const GOALS = [
  { key: 'principal', name: 'Set principal', short: 'Principal' },
  { key: 'master', name: 'Master set', short: 'Master' },
  { key: 'ultra', name: 'Master ultra set', short: 'Ultra' },
];
export const GOAL_KEYS = GOALS.map((g) => g.key);
const INFO = new Map(GOALS.map((g) => [g.key, g]));

export const GOAL_NOTE_MAX = 160;
const MAX_INDEX = 99999;
const MAX_RANGES = 500;

/** « 1-103, 141 » → [[1, 103], [141, 141]], triées et fusionnées. */
export function parseRanges(raw, label = 'Objectif') {
  const parts = String(raw ?? '').replace(/\s*[-–—]\s*/g, '-').split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) throw new HttpError(400, `${label} : dites quelles cartes en font partie (« 1-103, 141 », ou « * » pour toutes)`);
  if (parts.length > MAX_RANGES) throw new HttpError(400, `${label} : ${MAX_RANGES} intervalles au plus`);
  const ranges = parts.map((part) => {
    const m = part.match(/^(\d{1,5})(?:-(\d{1,5}))?$/);
    const from = Number(m?.[1]);
    const to = m?.[2] === undefined ? from : Number(m[2]);
    if (!m || from < 1 || to > MAX_INDEX || to < from) {
      throw new HttpError(400, `${label} : « ${part.slice(0, 20)} » n'est pas une position ou un intervalle (« 1-103 »)`);
    }
    return [from, to];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const merged = [];
  for (const [from, to] of ranges) {
    const last = merged[merged.length - 1];
    if (last && from <= last[1] + 1) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  }
  return merged;
}

export const formatRanges = (ranges) => ranges.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ');

/** Les positions d'une série, écrites en intervalles : [1, 2, 3, 7] → « 1-3, 7 ». */
export const rangesOf = (indexes) => formatRanges(parseRanges(indexes.join(',')));

/** Prédicat « cette position fait partie de l'objectif ». */
export function goalMatcher(goal) {
  if (goal.cards === '*') return () => true;
  const ranges = parseRanges(goal.cards);
  return (index) => ranges.some(([from, to]) => index >= from && index <= to);
}

/** [{ key, cards, versions, note }] ; null ou liste vide : aucun objectif. */
export function parseGoals(raw) {
  if (raw === null) return [];
  if (!Array.isArray(raw)) throw new HttpError(400, '« goals » doit être une liste d\'objectifs');
  const byKey = new Map();
  for (const g of raw) {
    const info = INFO.get(g?.key);
    if (!info) throw new HttpError(400, `Objectif inconnu « ${String(g?.key ?? '').slice(0, 20)} » : ${GOAL_KEYS.join(', ')}`);
    if (byKey.has(info.key)) throw new HttpError(400, `${info.name} : donné deux fois`);
    const cards = String(g.cards ?? '').trim() === '*' ? '*' : formatRanges(parseRanges(g.cards, info.name));

    let versions = null;
    if (g.versions === '*') versions = '*';
    else if (g.versions !== null && g.versions !== undefined) {
      if (!Array.isArray(g.versions)) throw new HttpError(400, `${info.name} : « versions » doit être null, « * » ou une liste de tirages`);
      const list = [...new Set(g.versions.map((v) => String(v).trim().slice(0, 60)).filter(Boolean))].slice(0, 20);
      versions = list.length ? list : null;
    }
    byKey.set(info.key, { key: info.key, cards, versions, note: String(g.note ?? '').trim().slice(0, GOAL_NOTE_MAX) || null });
  }
  return GOAL_KEYS.filter((k) => byKey.has(k)).map((k) => byKey.get(k));
}

/**
 * Ce qu'une carte apporte à chaque objectif : `[{ k: 'principal' }, { k:
 * 'master', v: ['Standard', 'Reverse'] }]`. `v` n'est posé que si l'objectif
 * demande au moins deux tirages de cette carte.
 */
export function goalsOfCard(goals, matchers, card) {
  const out = [];
  goals.forEach((g, i) => {
    if (!matchers[i](card.index)) return;
    const own = card.versions ?? [];
    const v = g.versions === '*' ? own : g.versions ? own.filter((x) => g.versions.includes(x)) : [];
    out.push(v.length > 1 ? { k: g.key, v: [...new Set(v)] } : { k: g.key });
  });
  return out;
}

const piecesOf = (membership) => membership.v?.length ?? 1;

/** Combien de cartes, et combien d'exemplaires différents à réunir, par objectif. */
export function countGoals(goals, cards) {
  const matchers = goals.map(goalMatcher);
  const counts = Object.fromEntries(goals.map((g) => [g.key, { cards: 0, total: 0 }]));
  for (const card of cards) {
    for (const m of goalsOfCard(goals, matchers, card)) {
      counts[m.k].cards += 1;
      counts[m.k].total += piecesOf(m);
    }
  }
  return counts;
}

/**
 * Refuse (400) un objectif qui ne désigne aucune de ces cartes, avant toute
 * écriture. Une série encore vide passe : ses objectifs se règlent d'avance.
 */
export function assertGoalsMatch(goals, cards) {
  if (!goals.length || !cards.length) return;
  const counts = countGoals(goals, cards);
  const empty = goals.find((g) => !counts[g.key].cards);
  if (empty) throw new HttpError(400, `${INFO.get(empty.key).name} : aucune carte de la série aux positions « ${empty.cards.slice(0, 60)} »`);
}

/**
 * Recopie l'appartenance sur les cartes et dans les collections, et les totaux
 * sur la série. Appelée par `refreshSeriesCatalog`, donc après chaque écriture
 * du catalogue : une carte ajoutée entre d'elle-même dans les objectifs qui la
 * demandent. N'écrit que ce qui change.
 */
export async function syncSeriesGoals(seriesId) {
  const series = await col.series().findOne({ _id: seriesId }, { projection: { goals: 1, goalCounts: 1 } });
  const goals = series?.goals ?? [];
  if (!goals.length && !series?.goalCounts) return;

  const cards = await col.cards().find({ seriesId }, { projection: { index: 1, versions: 1, goals: 1 } }).toArray();
  const matchers = goals.map(goalMatcher);
  const changed = [];
  for (const card of cards) {
    const next = goalsOfCard(goals, matchers, card);
    if (JSON.stringify(next) !== JSON.stringify(card.goals ?? [])) changed.push([card._id, next]);
  }
  for (let i = 0; i < changed.length; i += 500) {
    const part = changed.slice(i, i + 500);
    await col.cards().bulkWrite(part.map(([_id, next]) => ({ updateOne: { filter: { _id }, update: { $set: { goals: next } } } })), { ordered: false });
    await col.items().bulkWrite(part.map(([cardId, next]) => ({ updateMany: { filter: { cardId }, update: { $set: { 'card.goals': next } } } })), { ordered: false });
  }
  await col.series().updateOne({ _id: seriesId }, goals.length
    ? { $set: { goalCounts: countGoals(goals, cards) } }
    : { $unset: { goalCounts: '' } });
}

/* ------------------------------------------------------------ progression */

/**
 * Tirages qu'un collectionneur détient d'une carte, comme expression Mongo.
 *
 * Un exemplaire porte son tirage (`copies[].version`) quand on l'a dit ; sinon
 * il vaut le **premier** tirage de la carte, la carte ordinaire. Deux
 * exemplaires sans précision ne font donc jamais une reverse : une progression
 * ne se vante pas de ce que personne n'a déclaré.
 */
const versionsHeld = (copies, cardVersions) => ({
  $setUnion: [{
    $map: {
      input: { $ifNull: [copies, []] },
      as: 'c',
      in: { $ifNull: ['$$c.version', { $ifNull: [{ $first: { $ifNull: [cardVersions, []] } }, ''] }] },
    },
  }, []],
});

/** Le tirage d'un exemplaire : celui qu'on a dit, sinon le premier de la carte. */
export const printingOf = (copy, cardVersions) => copy.version ?? cardVersions?.[0] ?? '';

/** Le même calcul que `versionsHeld`, en JavaScript. */
export function heldVersions(copies, cardVersions) {
  return [...new Set((copies ?? []).map((c) => printingOf(c, cardVersions)))];
}

/**
 * Lignes brutes de la progression : pour chaque groupe et objectif, combien de
 * cartes sont détenues `q` fois et apportent `h` tirages demandés.
 */
export async function aggregateGoals(match, groupKey) {
  const rows = await col.items().aggregate([
    { $match: { ...match, 'card.goals.0': { $exists: true } } },
    { $project: { k: groupKey, quantity: 1, goals: '$card.goals', held: versionsHeld('$copies', '$card.versions') } },
    { $unwind: '$goals' },
    {
      $group: {
        _id: {
          k: '$k',
          g: '$goals.k',
          q: '$quantity',
          h: {
            $cond: [
              { $gt: [{ $size: { $ifNull: ['$goals.v', []] } }, 1] },
              { $size: { $setIntersection: ['$held', { $ifNull: ['$goals.v', []] }] } },
              1,
            ],
          },
        },
        n: { $sum: 1 },
      },
    },
  ], { allowDiskUse: true }).toArray();

  const byKey = new Map();
  for (const { _id, n } of rows) {
    const key = String(_id.k);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push({ goal: _id.g, q: _id.q ?? 0, held: _id.h, cards: n });
  }
  return byKey;
}

const percent = (owned, total) => (total ? Math.round((owned / total) * 1000) / 10 : 0);

/**
 * Progression par objectif : `{ principal: { cards, total, owned, missing,
 * completion, levels } }`.
 *
 * `levels[n]` suit la règle des niveaux : le classeur n compte les cartes
 * détenues au moins n fois. Les tirages ne se comptent que dans le premier
 * classeur — un deuxième exemplaire d'une reverse n'est rangé nulle part à la
 * main, personne ne peut dire dans quel classeur il va.
 */
export function buildGoalStats(series, rows = []) {
  const out = {};
  for (const g of series?.goals ?? []) {
    const count = series.goalCounts?.[g.key];
    if (!count) continue;
    const mine = rows.filter((r) => r.goal === g.key && r.q > 0);
    const owned = mine.reduce((n, r) => n + r.held * r.cards, 0);
    const top = Math.min(20, mine.reduce((m, r) => Math.max(m, r.q), 0));
    const levels = [];
    for (let level = 1; level <= top; level += 1) {
      const have = level === 1 ? owned : mine.reduce((n, r) => n + (r.q >= level ? r.cards : 0), 0);
      const total = level === 1 ? count.total : count.cards;
      levels.push({ level, owned: have, total, completion: percent(have, total) });
    }
    out[g.key] = {
      cards: count.cards,
      total: count.total,
      owned,
      missing: Math.max(0, count.total - owned),
      completion: percent(owned, count.total),
      levels,
    };
  }
  return out;
}

/** Les objectifs d'une série tels qu'un écran les lit : nom, règle, progression du collectionneur. */
export function goalsForUser(series, stats) {
  const mine = stats?.goals ?? {};
  const fresh = buildGoalStats(series);
  return (series?.goals ?? []).filter((g) => fresh[g.key]).map((g) => ({
    key: g.key,
    name: INFO.get(g.key).name,
    short: INFO.get(g.key).short,
    note: g.note ?? null,
    range: g.cards,
    versions: g.versions ?? null,
    ...(mine[g.key]?.total === fresh[g.key].total ? mine[g.key] : fresh[g.key]),
  }));
}

/** Un objectif de cette série, ou null ; une clé qu'elle n'a pas est refusée. */
export function parseGoalKey(raw, series) {
  if (raw === undefined || raw === null || raw === '' || raw === 'all') return null;
  const goal = (series.goals ?? []).find((g) => g.key === String(raw));
  if (!goal) throw new HttpError(400, `Cette série n'a pas d'objectif « ${String(raw).slice(0, 20)} »`);
  return goal.key;
}

/** Les cartes d'un objectif, comme filtre Mongo sur `cards` ; rien si on regarde toute la série. */
export const goalCardsMatch = (key) => (key ? { 'goals.k': key } : {});

/**
 * Étapes d'agrégation d'une carte face à un objectif, après `ownershipFields`
 * et `levelFields` : `goalNeed` (tirages demandés), `goalHave` (détenus) et
 * `goalMissing` (la liste de ceux qui manquent, vide si la carte ne compte
 * qu'une fois).
 */
export function goalStages(key, level = 1) {
  if (!key) return [];
  const several = { $and: [{ $gt: [{ $size: '$goalVersions' }, 1] }, level === 1] };
  return [
    {
      $addFields: {
        goalVersions: {
          $ifNull: [{ $first: { $map: { input: { $filter: { input: '$goals', as: 'g', cond: { $eq: ['$$g.k', key] } } }, as: 'g', in: '$$g.v' } } }, []],
        },
        goalHeld: versionsHeld('$copies', '$versions'),
      },
    },
    {
      $addFields: {
        goalNeed: { $cond: [several, { $size: '$goalVersions' }, 1] },
        goalMissing: { $cond: [several, { $filter: { input: '$goalVersions', as: 'v', cond: { $not: [{ $in: ['$$v', '$goalHeld'] }] } } }, []] },
      },
    },
    {
      $addFields: {
        goalHave: {
          $cond: [several, { $subtract: ['$goalNeed', { $size: '$goalMissing' }] }, { $cond: [{ $gt: ['$levelQty', 0] }, 1, 0] }],
        },
      },
    },
  ];
}
