import { pocketPlace } from './pocketPlace.js';
import { plainText } from '../../../shared/format/search.js';

/** Une ligne de `/tradebook/cards` : les zéros de la fin ne voyagent pas. */
function readCard(row, at, series) {
  const value = (name) => row[at.get(name)] || 0;
  const name = value('name');
  return {
    id: `${series.id}:${value('index')}`,
    index: value('index'), number: value('number'), name, image: value('image'), price: value('priceEur'), qty: value('quantity'),
    held: value('held') || {}, wanted: value('wanted'), printings: value('printings') || [], spare: value('spare'), spares: value('spares') || {},
    place: pocketPlace(value('pocket'), series), text: plainText(`${name} ${series.title} ${series.code ?? ''}`), series,
  };
}

/** Le sommaire et ses cartes, réunis : [{ …série, title, cards }], dans l'ordre du sommaire. */
export function readBook(summary, books) {
  const bookOf = new Map(books.flatMap(({ columns, data }) => {
    const at = new Map(columns.map((name, i) => [name, i]));
    return data.map((book) => [book.id, { book, at }]);
  }));
  return summary.filter((entry) => bookOf.has(entry.id)).map((entry) => {
    const { book, at } = bookOf.get(entry.id);
    const series = { ...entry, title: entry.alias || entry.name, pockets: book.pockets, volumePages: book.volumePages, volumes: book.volumes };
    return { ...series, cards: book.cards.map((row) => readCard(row, at, series)) };
  });
}
