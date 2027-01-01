import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { normalize } from '../../../core/text.js';
import { countPrintings } from '../../collection/domain/printings.js';
import { signedImage } from '../../media/services/signedLinks.js';
import { visibleCardsFilter } from '../../series/domain/visibility.js';

const PROJECTION = { index: 1, number: 1, name: 1, rarity: 1, image: 1, seriesId: 1, ownerId: 1, identifier: 1, versions: 1 };
const MAX_NAMES = 8;

/**
 * Une carte par ce qu'on en lit, pour l'application mobile quand la caméra voit
 * une carte hors de la série affichée : son identifiant imprimé, ou son numéro
 * avec les lignes du haut, dont l'une est son nom — toutes les cartes ne
 * portent pas le code de leur série. Sa propre série privée passe avant le
 * catalogue ; rien de visible : 404.
 */
export async function identifyCard({ scope, query }) {
  const { userId } = scope;
  const found = await col.cards()
    .find({ ...readingFilter(query), ...visibleCardsFilter(userId) }, { projection: PROJECTION })
    .limit(10).toArray();
  const card = found.find((c) => c.ownerId && String(c.ownerId) === String(userId)) ?? found[0];
  if (!card) throw new HttpError(404, 'Aucune carte de vos collections ne porte cet identifiant');

  const [series, item, state] = await Promise.all([
    col.series().findOne({ _id: card.seriesId }, { projection: { name: 1, code: 1, setNumber: 1, language: 1, ownerId: 1, categoryId: 1 } }),
    col.items().findOne({ userId, cardId: card._id }, { projection: { quantity: 1, 'copies.version': 1 } }),
    col.userSeries().findOne({ userId, seriesId: card.seriesId }, { projection: { tracked: 1 } }),
  ]);

  return {
    card: {
      id: card._id,
      identifier: card.identifier,
      index: card.index,
      number: card.number,
      name: card.name,
      rarity: card.rarity ?? null,
      image: signedImage(card.image, series),
      qty: item?.quantity ?? 0,
      versions: card.versions ?? [],
      held: countPrintings(item?.copies, card.versions),
    },
    series: {
      id: series._id,
      name: series.name,
      code: series.code ?? series.setNumber,
      language: series.language ?? null,
      categoryId: series.categoryId ?? null,
      tracked: state?.tracked ?? false,
    },
  };
}

function readingFilter({ id, number, names, series, index }) {
  // Une carte du carnet d'échange, qui ne garde que sa série et son rang.
  if (series) return { seriesId: oid(series, 'série'), index: Number.parseInt(index, 10) || 0 };
  const printed = String(number ?? '').replace(/\s+/g, '').slice(0, 20);
  const wanted = String(names ?? '').split('\n').map((name) => normalize(name).slice(0, 80)).filter((name) => name.length > 2).slice(0, MAX_NAMES);
  if (printed && wanted.length) return { searchName: { $in: wanted }, number: printed };
  const identifier = normalizeIdentifier(id);
  if (!identifier || identifier.length > 80) throw new HttpError(400, 'Identifiant de carte attendu, par exemple DLR-fr-007/103');
  return { identifier };
}

/** « dlr-FR-007/103 » → « DLR-fr-007/103 » : la casse lue par une caméra n'est pas sûre. */
function normalizeIdentifier(raw) {
  const m = String(raw ?? '').replace(/\s+/g, '').match(/^([^-]+)-([^-]+)-(.+)$/);
  return m ? `${m[1].toUpperCase()}-${m[2].toLowerCase()}-${m[3]}` : null;
}
