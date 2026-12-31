import { HttpError } from '../../../core/http/HttpError.js';
import { parseGoalKey } from '../../series/domain/goals.js';
import { parseLevel } from '../../series/domain/levels.js';
import { loadVisibleSeries } from '../../series/services/loadSeries.js';
import { setUserState } from '../../series/services/setUserState.js';
import { mergeUserState, userStateOf } from '../../series/services/userState.js';
import { binderAtLevel, normalizeBinder } from '../domain/physicalBinder.js';
import { arrangedFor, arrangePockets } from '../domain/pocketPlan.js';
import { loadBinderEntries } from './loadBinderPlan.js';

const POCKET_MAX = 49_999;
const LEAD_MAX = 36;

function pocket(raw, name) {
  if (!Number.isInteger(raw) || raw < 0 || raw > POCKET_MAX) throw new HttpError(400, `« ${name} » doit être le numéro d'une pochette`);
  return raw;
}

/** Ce que chaque geste demande, contrôlé avant toute écriture. */
const MOVES = {
  move: (body) => ({ from: pocket(body.from, 'from'), to: pocket(body.to, 'to') }),
  blank: (body) => ({ pocket: pocket(body.pocket, 'pocket'), on: body.on !== false }),
  page: (body) => ({ pocket: pocket(body.pocket, 'pocket'), on: body.on !== false }),
  lead: (body) => {
    if (!Number.isInteger(body.count) || body.count < 0 || body.count > LEAD_MAX) {
      throw new HttpError(400, `Entre 0 et ${LEAD_MAX} pochettes vides au début`);
    }
    return { count: body.count };
  },
  reset: () => ({}),
};

/**
 * Range le classeur comme on le ferait à la main : déplacer une carte, laisser
 * une pochette vide, commencer une page neuve (`arrangePockets`). Les cartes
 * possédées ne sont pas touchées ; seul l'ordre du classeur change.
 */
export async function arrangeBinder({ user, params, body }) {
  const parse = Object.hasOwn(MOVES, body?.action ?? '') ? MOVES[body.action] : null;
  if (!parse) throw new HttpError(400, `« action » : ${Object.keys(MOVES).join(', ')}`);
  const move = parse(body);

  const seen = await loadVisibleSeries(params.id, user);
  const state = await userStateOf(user._id, seen._id);
  const series = mergeUserState(seen, state, user._id);
  const level = parseLevel(body.level);
  const goal = body.goal === undefined ? series.goal : parseGoalKey(body.goal, series);
  const binder = binderAtLevel(series, level);

  const { entries } = await loadBinderEntries({ seriesId: series._id, goal, binder });
  const { blanks, breaks, placed } = arrangePockets(entries, arrangedFor(binder, goal), body.action, move);
  const next = normalizeBinder({ ...binder, arrangements: { ...binder.arrangements, [goal ?? 'all']: { blanks, breaks, placed } } });
  await setUserState(user._id, seen, level > 1 ? { binders: { ...series.binders, [level]: next } } : { binder: next });
  return { level, binder: next };
}
