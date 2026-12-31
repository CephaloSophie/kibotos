import { HttpError } from '../../../core/http/HttpError.js';
import { normalizeBinder } from '../../binders/domain/binderLayout.js';
import { parseCovers } from '../../binders/domain/covers.js';
import { parseTheme } from '../../binders/domain/theme.js';
import { parseGoalKey, parseGoals } from './goals.js';
import { MAX_LEVELS } from './levels.js';

const levelOf = (raw) => {
  const level = Number.parseInt(raw, 10);
  return Number.isInteger(level) && level >= 1 && level <= MAX_LEVELS ? level : null;
};

function parseRuns(raw) {
  const runs = levelOf(raw);
  if (!runs) throw new HttpError(400, `Le nombre de fois doit être un entier entre 1 et ${MAX_LEVELS}`);
  return runs;
}

/** Le nom de chaque niveau : `{ 1: 'Boîte rouge' }` ; un nom vide l'efface. */
function parseRunLabels(raw) {
  if (raw === null) return {};
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new HttpError(400, '« runLabels » doit être un objet { niveau: nom }');
  }
  return Object.fromEntries(Object.entries(raw)
    .map(([key, value]) => [levelOf(key), String(value ?? '').trim().slice(0, 80)])
    .filter(([level, label]) => level && label));
}

/** Le niveau du classeur d'accueil du mobile ; `null` ou `false` le retire. */
function parseHome(raw) {
  if (raw === null || raw === false) return null;
  const level = levelOf(raw);
  if (!level) throw new HttpError(400, `Le classeur d'accueil doit être un entier entre 1 et ${MAX_LEVELS}`);
  return level;
}

/** Les classeurs favoris : la liste entière des niveaux marqués, pour qu'un envoi répété ne change rien. */
function parseStarred(raw) {
  const levels = raw ?? [];
  if (!Array.isArray(levels) || levels.some((n) => !Number.isInteger(n) || levelOf(n) !== n)) {
    throw new HttpError(400, `Les classeurs favoris sont une liste d'entiers entre 1 et ${MAX_LEVELS}`);
  }
  return [...new Set(levels)].sort((a, b) => a - b);
}

/** Les couvertures. La couleur du classeur 1 est celle de la série partout : elle reste dans `theme`. */
function parseBinderCovers(raw) {
  const { 1: first, ...others } = parseCovers(raw);
  if (first?.theme === undefined) return { covers: { ...(first ? { 1: first } : {}), ...others } };
  const { theme, ...rest } = first;
  return { theme, covers: { ...(Object.keys(rest).length ? { 1: rest } : {}), ...others } };
}

/**
 * Ce qu'un collectionneur règle **pour lui seul** : suivi, surnom, nombre de
 * fois, nom de chaque niveau, classeur, couvertures, favoris, objectif poursuivi.
 * Seuls les champs présents dans la demande sortent d'ici.
 */
export function parseSeriesSettings(body, series) {
  const given = (key) => body[key] !== undefined;
  return {
    ...(given('tracked') ? { tracked: Boolean(body.tracked), trackedAt: body.tracked ? new Date() : null } : {}),
    ...(typeof body.notes === 'string' ? { notes: body.notes.slice(0, 2000) } : {}),
    ...(given('alias') ? { alias: String(body.alias ?? '').trim().slice(0, 80) || null } : {}),
    ...(given('runs') ? { runs: parseRuns(body.runs) } : {}),
    ...(given('runLabels') ? { runLabels: parseRunLabels(body.runLabels) } : {}),
    ...(given('binder') ? { binder: normalizeBinder(body.binder) } : {}),
    ...(given('accueil') ? { accueil: parseHome(body.accueil) } : {}),
    ...(given('starred') ? { starred: parseStarred(body.starred) } : {}),
    ...(given('theme') ? { theme: parseTheme(body.theme) } : {}),
    ...(given('covers') ? parseBinderCovers(body.covers) : {}),
    // Ce que montrent le classeur, le pourcentage et les manquantes ; null : toute la série.
    ...(given('goal') ? { goal: parseGoalKey(body.goal, given('goals') ? { goals: parseGoals(body.goals) } : series) } : {}),
  };
}
