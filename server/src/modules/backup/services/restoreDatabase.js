import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { BSON } from 'mongodb';

const BATCH = 1000;
const parse = (text) => BSON.EJSON.parse(text, { relaxed: false });

/** Les copies d'avant la 2.8.0 : tout le fichier d'un bloc. */
async function* readWhole(file) {
  const { collections } = parse(await readFile(file, 'utf8'));
  for (const [name, { indexes, documents }] of Object.entries(collections)) {
    yield { name, indexes };
    for (const doc of documents) yield { doc };
  }
}

async function* readLines(file) {
  const lines = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
  let ended = false;
  for await (const line of lines) {
    const opening = line.match(/^,?("(?:[^"\\]|\\.)*"):\{"indexes":(.*),"documents":\[$/);
    if (opening) yield { name: JSON.parse(opening[1]), indexes: parse(opening[2]) };
    else if (line === '}}') ended = true;
    else if (line !== ']}' && !line.startsWith('{"database":')) yield { doc: parse(line.replace(/^,/, '')) };
  }
  if (!ended) throw new Error('Fichier incomplet : la copie a été coupée');
}

export async function assertEmpty(db) {
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    if (await db.collection(name).findOne({}, { projection: { _id: 1 } })) {
      throw new Error(`La base « ${db.databaseName} » contient déjà des données : donnez le nom d'une base neuve`);
    }
  }
}

/**
 * Recharge une copie complète dans une base **neuve**, jamais par-dessus une
 * autre : on regarde ce qu'elle contient, puis on décide laquelle sert.
 */
export async function restoreDatabase(file, db) {
  await assertEmpty(db);
  const counts = {};
  let target = null;
  let batch = [];
  const flush = async () => {
    if (batch.length) await db.collection(target).insertMany(batch, { ordered: false });
    batch = [];
  };
  for await (const part of file.endsWith('.gz') ? readLines(file) : readWhole(file)) {
    if (part.name) {
      await flush();
      target = part.name;
      counts[target] = 0;
      const indexes = part.indexes.filter((index) => index.name !== '_id_').map(({ v: _v, ns: _ns, ...index }) => index);
      if (indexes.length) await db.collection(target).createIndexes(indexes);
    } else {
      batch.push(part.doc);
      counts[target] += 1;
      if (batch.length === BATCH) await flush();
    }
  }
  await flush();
  return counts;
}
