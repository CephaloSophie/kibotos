import { HttpError } from '../../../core/http/HttpError.js';
import { formatRanges, parseRanges } from './goalRanges.js';

/**
 * Objectifs d'une série : ce que « la finir » veut dire.
 *
 * Une même série se collectionne de trois façons — le set principal, le master
 * set, le master ultra set. Le back-office dit, série par série, lesquelles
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
const INFO = new Map(GOALS.map((goal) => [goal.key, goal]));
export const goalInfo = (key) => INFO.get(key);

const NOTE_MAX = 160;
const VERSIONS_MAX = 20;

/** `null`, « * », ou une liste de tirages sans doublon. */
function parseGoalVersions(raw, label) {
  if (raw === '*') return '*';
  if (raw === null || raw === undefined) return null;
  if (!Array.isArray(raw)) throw new HttpError(400, `${label} : « versions » doit être null, « * » ou une liste de tirages`);
  const list = [...new Set(raw.map((v) => String(v).trim().slice(0, 60)).filter(Boolean))].slice(0, VERSIONS_MAX);
  return list.length ? list : null;
}

function parseGoal(raw) {
  const info = INFO.get(raw?.key);
  if (!info) throw new HttpError(400, `Objectif inconnu « ${String(raw?.key ?? '').slice(0, 20)} » : ${[...INFO.keys()].join(', ')}`);
  return {
    key: info.key,
    cards: String(raw.cards ?? '').trim() === '*' ? '*' : formatRanges(parseRanges(raw.cards, info.name)),
    versions: parseGoalVersions(raw.versions, info.name),
    note: String(raw.note ?? '').trim().slice(0, NOTE_MAX) || null,
  };
}

/** [{ key, cards, versions, note }], dans l'ordre de GOALS ; null ou liste vide : aucun objectif. */
export function parseGoals(raw) {
  if (raw === null) return [];
  if (!Array.isArray(raw)) throw new HttpError(400, '« goals » doit être une liste d\'objectifs');
  const byKey = new Map();
  for (const goal of raw.map(parseGoal)) {
    if (byKey.has(goal.key)) throw new HttpError(400, `${INFO.get(goal.key).name} : donné deux fois`);
    byKey.set(goal.key, goal);
  }
  return GOALS.filter(({ key }) => byKey.has(key)).map(({ key }) => byKey.get(key));
}

/** Un objectif de cette série, ou null ; une clé qu'elle n'a pas est refusée. */
export function parseGoalKey(raw, series) {
  if (raw === undefined || raw === null || raw === '' || raw === 'all') return null;
  const goal = (series.goals ?? []).find((g) => g.key === String(raw));
  if (!goal) throw new HttpError(400, `Cette série n'a pas d'objectif « ${String(raw).slice(0, 20)} »`);
  return goal.key;
}

/** Prédicat « cette position fait partie de l'objectif ». */
function goalMatcher(goal) {
  if (goal.cards === '*') return () => true;
  const ranges = parseRanges(goal.cards);
  return (index) => ranges.some(([from, to]) => index >= from && index <= to);
}

/** Les tirages qu'un objectif demande de cette carte. */
function versionsAsked(goal, card) {
  const own = [...new Set(card.versions ?? [])];
  if (goal.versions === '*') return own;
  return goal.versions ? own.filter((v) => goal.versions.includes(v)) : [];
}

/**
 * Rend, pour une carte, ce qu'elle apporte à chaque objectif : `[{ k:
 * 'principal' }, { k: 'master', v: ['Standard', 'Reverse'] }]`. `v` n'est posé
 * que si l'objectif demande au moins deux tirages de cette carte.
 */
export function goalMembership(goals) {
  const tests = goals.map((goal) => ({ goal, matches: goalMatcher(goal) }));
  return (card) => tests.filter(({ matches }) => matches(card.index)).map(({ goal }) => {
    const v = versionsAsked(goal, card);
    return v.length > 1 ? { k: goal.key, v } : { k: goal.key };
  });
}

/** Combien de cartes, et combien d'exemplaires différents à réunir, par objectif. */
export function countGoals(goals, cards) {
  const counts = Object.fromEntries(goals.map((goal) => [goal.key, { cards: 0, total: 0 }]));
  for (const { k, v } of cards.flatMap(goalMembership(goals))) {
    counts[k].cards += 1;
    counts[k].total += v?.length ?? 1;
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
  const empty = goals.find((goal) => !counts[goal.key].cards);
  if (empty) throw new HttpError(400, `${INFO.get(empty.key).name} : aucune carte de la série aux positions « ${empty.cards.slice(0, 60)} »`);
}
