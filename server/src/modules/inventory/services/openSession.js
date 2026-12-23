import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { loadVisibleSeries } from '../../series/services/loadSeries.js';
import { mergeUserState, userStateOf } from '../../series/services/userState.js';
import { stateMatch } from '../domain/binderShare.js';
import { SESSION_SCOPES, sessionLine } from '../domain/sessionLine.js';

/**
 * Ouvre un pointage : l'application fige ce qu'elle croit détenir, vous
 * comptez les vraies cartes, et l'écart se lit ensuite ligne par ligne.
 */
export async function openSession(request) {
  const userId = request.user._id;
  const scope = SESSION_SCOPES.includes(request.body?.scope) ? request.body.scope : 'binder';
  const seriesId = request.body?.seriesId ? oid(request.body.seriesId, 'série') : null;

  const series = seriesId
    ? mergeUserState(await loadVisibleSeries(seriesId, request.user), await userStateOf(userId, seriesId), userId)
    : null;

  const match = seriesId ? { userId, seriesId } : stateMatch(request);
  const runs = Math.max(1, series?.runs ?? 1);

  const items = await col.items()
    .find(match, { projection: { cardId: 1, seriesId: 1, quantity: 1, card: 1, setNumber: 1 } })
    .sort({ setNumber: 1, 'card.index': 1 })
    .limit(MAX_LINES + 1)
    .toArray();

  if (items.length > MAX_LINES) {
    throw new HttpError(400, `Un pointage porte sur ${MAX_LINES} cartes au maximum — choisissez une série`);
  }
  if (!items.length) throw new HttpError(400, 'Rien à pointer : aucune carte possédée dans cette sélection');

  // Sans série en contexte, chaque carte suit le `runs` de la sienne.
  const runsBySeries = new Map();
  if (!seriesId) {
    const all = await col.userSeries().find({ userId }, { projection: { seriesId: 1, runs: 1 } }).toArray();
    for (const s of all) runsBySeries.set(String(s.seriesId), Math.max(1, s.runs ?? 1));
  }

  const lines = items
    .map((item) => sessionLine(item, seriesId ? runs : runsBySeries.get(String(item.seriesId)) ?? 1, scope))
    .filter(Boolean);

  if (!lines.length) throw new HttpError(400, 'Rien à pointer dans cette portée');

  const doc = {
    userId,
    scope,
    seriesId,
    seriesName: series?.name ?? 'Toutes les séries',
    runs,
    status: 'open',
    startedAt: new Date(),
    closedAt: null,
    expectedCopies: lines.reduce((n, l) => n + l.expected, 0),
    countedCopies: 0,
    lines,
    result: null,
    note: null,
  };

  const { insertedId } = await col.inventories().insertOne(doc);
  return { ...doc, _id: insertedId };
}

/**
 * Espace inventaire : confronter ce que dit l'application et ce qu'il y a
 * vraiment dans les classeurs et les boîtes.
 *
 * Deux notions structurent tout le module :
 *
 * - **en classeur** : les exemplaires qui garnissent les classeurs d'une
 *   série. Une série faite R fois range, pour chaque carte, `min(quantité, R)`
 *   exemplaires ;
 * - **supplémentaires** : tout le reste, `max(0, quantité − R)`. Ce sont les
 *   doubles qui dorment hors classeur, ceux qu'on échange ou qu'on vend.
 *
 * Ces deux mesures s'additionnent toujours au nombre d'exemplaires détenus.
 */
const MAX_LINES = 2000;
