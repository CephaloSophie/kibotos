import { clampInt } from '../../../core/numbers.js';
import { BINDER_THEMES } from './covers.js';

const isObject = (value) => Boolean(value) && typeof value === 'object';
const FLAGS = ['transparent', 'showEmpty', 'markComplete'];

const pockets = (binder) => ({
  rows: clampInt(binder.rows, 1, 6, 3),
  cols: clampInt(binder.cols, 1, 6, 3),
  spread: binder.spread === 1 ? 1 : 2,
  ...Object.fromEntries(FLAGS.filter((flag) => typeof binder[flag] === 'boolean').map((flag) => [flag, binder[flag]])),
});

const labels = (raw) => Object.fromEntries(Object.entries(raw)
  .filter(([level, name]) => /^\d{1,2}$/.test(level) && typeof name === 'string')
  .map(([level, name]) => [level, name.slice(0, 40)]));

const starredLevels = (raw) => [...new Set(raw.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20))].sort((a, b) => a - b);

/** Les réglages qu'un classeur importé précise pour cette série ; ceux qu'il tait restent en place. */
export function binderSettings(settings, series) {
  const { alias, runs, runLabels, binder, theme, goal, starred, notes, tracked } = settings ?? {};
  return {
    tracked: tracked !== false,
    ...(alias ? { alias: String(alias).slice(0, 80) } : {}),
    ...(runs ? { runs: clampInt(runs, 1, 20, 1) } : {}),
    ...(isObject(runLabels) ? { runLabels: labels(runLabels) } : {}),
    ...(isObject(binder) ? { binder: pockets(binder) } : {}),
    ...(BINDER_THEMES.includes(theme) ? { theme } : {}),
    ...((series.goals ?? []).some((g) => g.key === goal) ? { goal } : {}),
    ...(Array.isArray(starred) ? { starred: starredLevels(starred) } : {}),
    ...(notes ? { notes: String(notes).slice(0, 2000) } : {}),
  };
}
