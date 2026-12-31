import assert from 'node:assert/strict';
import { col } from '../../server/test/helpers.js';

const LEVELS = 20;

/** De la place pour mille classeurs ; avant toute requête du compte, que le serveur garde ensuite en mémoire. */
export const giveRoom = (username) => col.users().updateOne({ username }, { $set: { maxBinders: 1000 } });

/** Une bibliothèque de grand collectionneur : `count` séries d'une carte, faites vingt fois chacune. */
export async function fillLibrary({ client, count }) {
  const ids = [];
  for (let i = 1; i <= count; i += 1) {
    const { status, text, data } = await client.post('/api/series/import', {
      series: { name: `Coffret ${i}`, code: `CF${i}`, setNumber: `${900 + i}`, totalCards: 1 },
      cards: [{ number: '001/001', name: 'Lueur', priceEur: 1 }],
    });
    assert.equal(status, 201, text);
    assert.equal((await client.patch(`/api/series/${data.series._id}`, { tracked: true, runs: LEVELS })).status, 200);
    ids.push(data.series._id);
  }
  return ids;
}
