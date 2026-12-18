import express from 'express';
import { col } from '../db.js';
import { HttpError, asyncRoute } from '../lib.js';
import { visibleCardsFilter } from '../access.js';
import { signedImage } from '../media-links.js';

const router = express.Router();

/** « dlr-FR-007/103 » → « DLR-fr-007/103 » : la casse lue par une caméra n'est pas sûre. */
function normalizeIdentifier(raw) {
  const m = String(raw ?? '').replace(/\s+/g, '').match(/^([^-]+)-([^-]+)-(.+)$/);
  return m ? `${m[1].toUpperCase()}-${m[2].toLowerCase()}-${m[3]}` : null;
}

/**
 * Une carte par son identifiant imprimé, pour l'application mobile quand la
 * caméra lit une carte hors de la série affichée. Sa propre série privée
 * passe avant le catalogue ; rien de visible : 404.
 */
router.get('/identify', asyncRoute(async (req, res) => {
  const identifier = normalizeIdentifier(req.query.id);
  if (!identifier || identifier.length > 80) throw new HttpError(400, 'Identifiant de carte attendu, par exemple DLR-fr-007/103');
  const { userId } = req.scope;

  const found = await col.cards()
    .find({ identifier, ...visibleCardsFilter(userId) }, { projection: { index: 1, number: 1, name: 1, rarity: 1, image: 1, seriesId: 1, ownerId: 1, identifier: 1 } })
    .limit(10).toArray();
  const card = found.find((c) => c.ownerId && String(c.ownerId) === String(userId)) ?? found[0];
  if (!card) throw new HttpError(404, 'Aucune carte de vos collections ne porte cet identifiant');

  const [series, item, state] = await Promise.all([
    col.series().findOne({ _id: card.seriesId }, { projection: { name: 1, code: 1, setNumber: 1, language: 1, ownerId: 1, categoryId: 1 } }),
    col.items().findOne({ userId, cardId: card._id }, { projection: { quantity: 1 } }),
    col.userSeries().findOne({ userId, seriesId: card.seriesId }, { projection: { tracked: 1 } }),
  ]);

  res.json({
    card: {
      id: card._id,
      identifier: card.identifier,
      index: card.index,
      number: card.number,
      name: card.name,
      rarity: card.rarity ?? null,
      image: signedImage(card.image, series),
      qty: item?.quantity ?? 0,
    },
    series: {
      id: series._id,
      name: series.name,
      code: series.code ?? series.setNumber,
      language: series.language ?? null,
      categoryId: series.categoryId ?? null,
      tracked: state?.tracked ?? false,
    },
  });
}));

export default router;
