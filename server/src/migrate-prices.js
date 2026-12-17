import { col } from './db.js';
import { marketPrice } from './lib.js';
import { recomputeAllStats } from './user-stats.js';

/**
 * Applique la majoration de prix aux données déjà en base.
 *
 * Avant : `priceEur` portait le prix relevé à la source.
 * Après  : `basePriceEur` porte ce prix source, et `priceEur` la valeur
 *          retenue (`p + 6p/10`), celle qu'affichent et calculent tous les
 *          écrans.
 *
 * La migration se reconnaît à la présence de `basePriceEur` : elle ne peut
 * donc pas s'appliquer deux fois, et une carte importée après coup est déjà
 * convertie par l'import lui-même.
 */
export async function migratePrices() {
  const pending = await col.cards()
    .find({ basePriceEur: { $exists: false } }, { projection: { priceEur: 1 } })
    .toArray();

  if (!pending.length) return { cards: 0, items: 0 };

  const ops = pending.map((c) => ({
    updateOne: {
      filter: { _id: c._id },
      update: {
        $set: {
          basePriceEur: c.priceEur ?? null,
          priceEur: marketPrice(c.priceEur),
        },
      },
    },
  }));
  for (let i = 0; i < ops.length; i += 500) {
    await col.cards().bulkWrite(ops.slice(i, i + 500), { ordered: false });
  }

  // Les lignes de collection embarquent un instantané de la carte : il doit
  // porter la même valeur, sinon les tris et les totaux divergeraient.
  const items = await col.items()
    .find({ 'card.basePriceEur': { $exists: false } }, { projection: { 'card.priceEur': 1 } })
    .toArray();

  const itemOps = items.map((it) => ({
    updateOne: {
      filter: { _id: it._id },
      update: {
        $set: {
          'card.basePriceEur': it.card?.priceEur ?? null,
          'card.priceEur': marketPrice(it.card?.priceEur),
        },
      },
    },
  }));
  for (let i = 0; i < itemOps.length; i += 500) {
    await col.items().bulkWrite(itemOps.slice(i, i + 500), { ordered: false });
  }

  // Les lots conservent eux aussi une copie de la carte au moment de l'ajout.
  const batches = await col.batches()
    .find({ 'lines.card.basePriceEur': { $exists: false } }, { projection: { lines: 1 } })
    .toArray();

  for (const batch of batches) {
    const lines = (batch.lines ?? []).map((l) => (l.card
      ? {
        ...l,
        card: {
          ...l.card,
          basePriceEur: l.card.basePriceEur ?? l.card.priceEur ?? null,
          priceEur: l.card.basePriceEur !== undefined ? l.card.priceEur : marketPrice(l.card.priceEur),
        },
      }
      : l));
    const valueEur = Math.round(lines.reduce((s, l) => s + (l.card?.priceEur ?? 0) * (l.quantity ?? 0), 0) * 100) / 100;
    await col.batches().updateOne(
      { _id: batch._id },
      { $set: { lines, 'totals.valueEur': valueEur } },
    );
  }

  await recomputeAllStats();
  return { cards: pending.length, items: items.length, batches: batches.length };
}
