import { col } from '../../../core/database/collections.js';
import { oid } from '../../../core/database/objectId.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { signedImage } from '../../media/services/signedLinks.js';
import { BOOK_COLUMNS, bookRows } from '../domain/bookRow.js';
import { bookSeries } from './bookSeries.js';

const MAX_SERIES = 40;

const grouped = (rows) => {
  const groups = new Map();
  for (const row of rows) {
    const key = String(row.seriesId);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return groups;
};

/** Les cartes de ces séries, une liste par carte dans l'ordre de `columns` ; `pockets` : les pochettes d'une page. */
export async function readBookCards({ user, query }) {
  const ids = [...new Set(String(query.series ?? '').split(',').filter(Boolean))];
  if (!ids.length || ids.length > MAX_SERIES) throw new HttpError(400, `De 1 à ${MAX_SERIES} séries à la fois`);
  // Le sommaire d'abord : si une carte change entre-temps, c'est l'ancien repère qui part, et la série se redemande.
  const found = await bookSeries({ userId: user._id, seriesIds: ids.map((id) => oid(id, 'série')) });
  const seriesId = { $in: found.map(({ series }) => series._id) };
  const [cards, items] = await Promise.all([
    col.cards().find({ seriesId }, { projection: { seriesId: 1, index: 1, number: 1, name: 1, image: 1, priceEur: 1, versions: 1, goals: 1 } })
      .sort({ seriesId: 1, index: 1 }).toArray(),
    col.items().find({ userId: user._id, seriesId }, { projection: { cardId: 1, quantity: 1, 'copies.version': 1 } }).toArray(),
  ]);
  const itemOf = new Map(items.map((item) => [String(item.cardId), item]));
  const cardsOf = grouped(cards);

  return {
    columns: BOOK_COLUMNS,
    data: found.map(({ series, state, stamp, goal, binder }) => {
      const { rows, volumePages, volumes } = bookRows(cardsOf.get(String(series._id)) ?? [], {
        goal: goal?.key ?? null,
        runs: state.runs ?? 1,
        binder,
        copiesOf: (card) => itemOf.get(String(card._id)),
        imageOf: (card) => signedImage(card.image, series),
      });
      return { id: series._id, stamp, pockets: binder.rows * binder.cols, volumePages, volumes, cards: rows };
    }),
  };
}
