import { col } from '../../core/database/collections.js';
import { audit } from '../../modules/audit/services/audit.js';

/*
 * Jusqu'à la 2.0.4, tout lot d'ajout s'arrêtait à 10 cartes différentes, quelle
 * que soit la série. La 2.0.5 donne à chaque série son booster, 50 sans
 * réglage : les séries qui existaient avant gardent donc leurs 10, sinon leur
 * comportement changerait sans que personne l'ait décidé.
 *
 * Une seule fois : la marque posée dans `migrations` l'empêche de repasser sur
 * un réglage fait depuis (un booster remis à « aucun réglage » doit le rester).
 */
export const BOOSTER_AVANT_2_0_5 = { size: 10, countRepeats: false };
export const MARQUE_BOOSTERS = 'boosters-2.0.5';

export async function migrateBoosters() {
  if (await col.migrations().findOne({ _id: MARQUE_BOOSTERS })) return { series: 0, deja: true };

  const anciennes = await col.series()
    .find({ booster: null }, { projection: { _id: 1, name: 1, ownerId: 1 } })
    .toArray();
  for (const s of anciennes) {
    await col.series().updateOne({ _id: s._id, booster: null }, { $set: { booster: { ...BOOSTER_AVANT_2_0_5 } } });
    // Une série privée ne regarde que son propriétaire : elle n'entre pas au journal de l'administration.
    if (!s.ownerId) {
      await audit(null, 'series.update', { type: 'series', id: s._id, label: s.name }, {
        changes: [{ field: 'booster', from: null, to: { ...BOOSTER_AVANT_2_0_5 } }],
        comment: 'Passage à la 2.0.5 : la série garde les 10 cartes différentes par lot qu\'avaient toutes les séries.',
      });
    }
  }

  await col.migrations().updateOne(
    { _id: MARQUE_BOOSTERS },
    { $setOnInsert: { at: new Date(), series: anciennes.length } },
    { upsert: true },
  );
  return { series: anciennes.length, deja: false };
}
