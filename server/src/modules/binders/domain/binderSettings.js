import { clampInt } from '../../../core/numbers.js';
import { isCoverTheme, parseCovers } from './covers.js';
import { mergeBinder } from './physicalBinder.js';

const isObject = (value) => Boolean(value) && typeof value === 'object';

/** Un fichier d'avant la double page par défaut n'en disait rien : il s'ouvrait sur deux. */
const pockets = (binder) => ({ ...mergeBinder(null, binder), spread: binder.spread === 1 ? 1 : 2 });

const perLevel = (raw) => Object.entries(raw).filter(([level]) => /^\d{1,2}$/.test(level) && level >= 1 && level <= 20);

const labels = (raw) => Object.fromEntries(perLevel(raw)
  .filter(([, name]) => typeof name === 'string')
  .map(([level, name]) => [level, name.slice(0, 40)]));

const starredLevels = (raw) => [...new Set(raw.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20))].sort((a, b) => a - b);

/** Une couverture d'un autre âge ne fait pas perdre le classeur : elle est ignorée. */
function coversOf(raw) {
  try { return { covers: parseCovers(raw) }; } catch { return {}; }
}

/** Les réglages qu'un classeur importé précise pour cette série ; ceux qu'il tait restent en place. */
export function binderSettings(settings, series) {
  const { alias, runs, runLabels, binder, binders, covers, theme, goal, starred, notes, tracked } = settings ?? {};
  return {
    tracked: tracked !== false,
    ...(alias ? { alias: String(alias).slice(0, 80) } : {}),
    ...(runs ? { runs: clampInt(runs, 1, 20, 1) } : {}),
    ...(isObject(runLabels) ? { runLabels: labels(runLabels) } : {}),
    ...(isObject(binder) ? { binder: pockets(binder) } : {}),
    ...(isObject(binders) ? { binders: Object.fromEntries(perLevel(binders).filter(([, b]) => isObject(b)).map(([level, b]) => [level, pockets(b)])) } : {}),
    ...(isObject(covers) ? coversOf(covers) : {}),
    ...(isCoverTheme(theme) ? { theme } : {}),
    ...((series.goals ?? []).some((g) => g.key === goal) ? { goal } : {}),
    ...(Array.isArray(starred) ? { starred: starredLevels(starred) } : {}),
    ...(notes ? { notes: String(notes).slice(0, 2000) } : {}),
  };
}

/** Les réglages d'une série tels qu'un fichier les emporte : ce que `binderSettings` relit. */
export const exportedSettings = (state) => ({
  tracked: !!state?.tracked,
  alias: state?.alias ?? null,
  runs: state?.runs ?? 1,
  runLabels: state?.runLabels ?? {},
  binder: state?.binder ?? null,
  binders: state?.binders ?? {},
  covers: state?.covers ?? {},
  theme: state?.theme ?? null,
  goal: state?.goal ?? null,
  starred: state?.starred ?? [],
  notes: state?.notes ?? null,
});
