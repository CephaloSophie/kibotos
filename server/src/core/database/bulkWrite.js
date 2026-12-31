const CHUNK = 500;

/** Écrit en masse, par paquets : l'ordre n'importe pas, une erreur remonte. */
export async function bulkWrite(collection, operations) {
  for (let i = 0; i < operations.length; i += CHUNK) {
    await collection.bulkWrite(operations.slice(i, i + CHUNK), { ordered: false });
  }
}
