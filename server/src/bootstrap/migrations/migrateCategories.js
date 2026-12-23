import { col } from '../../core/database/collections.js';
import { actorOf, audit } from '../../modules/audit/services/audit.js';
import { forgetCategories } from '../../modules/categories/services/categoriesCache.js';

/*
 * 2.2.0 : Pokémon n'est qu'une catégorie parmi d'autres. Chaque catégorie dit
 * qui édite ses cartes, et Kibôtos ouvre celles des éditeurs demandés par
 * l'architecte (20 décembre 2026), vides, prêtes à recevoir des séries.
 *
 * Une seule fois : la marque posée dans `migrations` l'empêche de recréer une
 * catégorie que le super administrateur aurait supprimée ou renommée depuis.
 * Une catégorie dont l'identifiant existe déjà n'est pas touchée.
 */
export const MARQUE_CATEGORIES = 'categories-2.2.0';
export const EDITEUR_POKEMON = 'The Pokémon Company';

export const CATEGORIES_2_2_0 = [
  {
    slug: 'yu-gi-oh', name: 'Yu-Gi-Oh!', publisher: 'Konami', icon: '🐉', color: '#7b3fa8', order: 10,
    description: 'Le jeu de cartes à collectionner Yu-Gi-Oh!',
  },
  {
    slug: 'panini', name: 'Panini', publisher: 'Panini', icon: '⚽', color: '#c8102e', order: 20,
    description: 'Cartes et vignettes de sport Panini',
  },
  {
    slug: 'topps', name: 'Topps', publisher: 'Topps', icon: '⚾', color: '#1d5fa8', order: 30,
    description: 'Cartes de sport Topps',
  },
];

export async function migrateCategories() {
  if (await col.migrations().findOne({ _id: MARQUE_CATEGORIES })) return { creees: 0, deja: true };

  const now = new Date();
  const signature = actorOf(null);
  // Pokémon reçoit son éditeur s'il n'en a pas encore.
  await col.categories().updateOne(
    { slug: 'pokemon', publisher: { $exists: false } },
    { $set: { publisher: EDITEUR_POKEMON, updatedAt: now } },
  );

  let creees = 0;
  for (const c of CATEGORIES_2_2_0) {
    const r = await col.categories().updateOne(
      { slug: c.slug },
      {
        $setOnInsert: {
          ...c,
          status: 'published',
          createdAt: now,
          updatedAt: now,
          createdBy: signature,
          updatedBy: signature,
          publishedAt: now,
          publishedBy: signature,
        },
      },
      { upsert: true },
    );
    if (r.upsertedId) {
      creees += 1;
      await audit(null, 'category.publish', { type: 'category', id: r.upsertedId, label: c.name }, {
        comment: `Passage à la 2.2.0 : catégorie ${c.name} (${c.publisher}) ouverte, vide.`,
      });
    }
  }
  forgetCategories();

  await col.migrations().updateOne(
    { _id: MARQUE_CATEGORIES },
    { $setOnInsert: { at: now, creees } },
    { upsert: true },
  );
  return { creees, deja: false };
}
