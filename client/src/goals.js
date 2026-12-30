import { levelStats } from './api.js';

/*
 * Objectifs d'une série : set principal, master set, master ultra set. Le
 * serveur dit lesquels existent et en fait les comptes (server/src/goals.js) ;
 * ici, on lit la progression à afficher, et l'administration compose les
 * cartes de chacun.
 */

export const GOALS = [
  { key: 'principal', name: 'Set principal' },
  { key: 'master', name: 'Master set' },
  { key: 'ultra', name: 'Master ultra set' },
];

export const goalOf = (series, key = series?.goal) => (key ? series?.goals?.find((g) => g.key === key) ?? null : null);

/**
 * Où en est un classeur, pour l'objectif poursuivi : `{ owned, total, missing,
 * completion, valueEur, goal }`. Sans objectif, ce sont les compteurs du
 * niveau, inchangés.
 */
export function progressOf(series, level = 1, key = series?.goal) {
  const base = levelStats(series, level);
  const goal = goalOf(series, key);
  if (!goal) return { ...base, total: series?.totalCards ?? 0, goal: null };
  const at = goal.levels?.find((l) => l.level === level)
    ?? { owned: 0, total: level === 1 ? goal.total : goal.cards, completion: 0 };
  return { ...base, owned: at.owned, total: at.total, missing: at.total - at.owned, completion: at.completion, goal };
}

/* ------------------------------------------------ composer un objectif */

/** « 1-103, 141 » → Set des positions ; « * » → null, toutes ; undefined si le texte est faux. */
export function readRanges(text) {
  const raw = String(text ?? '').trim();
  if (raw === '*') return null;
  const out = new Set();
  for (const part of raw.replace(/\s*[-–—]\s*/g, '-').split(/[,;\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d{1,5})(?:-(\d{1,5}))?$/);
    const from = Number(m?.[1]);
    const to = m?.[2] === undefined ? from : Number(m[2]);
    if (!m || from < 1 || to < from) return undefined;
    for (let i = from; i <= to; i += 1) out.add(i);
  }
  return out;
}

/** [1, 2, 3, 7] → « 1-3, 7 » */
export function writeRanges(indexes) {
  const list = [...new Set(indexes)].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < list.length; i += 1) {
    const from = list[i];
    while (list[i + 1] === list[i] + 1) i += 1;
    out.push(from === list[i] ? `${from}` : `${from}-${list[i]}`);
  }
  return out.join(', ');
}

/** Ce qu'une carte apporte à un objectif : 1, ou autant que de tirages demandés. */
export function piecesOf(card, versions) {
  const own = card.versions ?? [];
  const wanted = versions === '*' ? own : versions ? own.filter((v) => versions.includes(v)) : [];
  return Math.max(1, wanted.length);
}
