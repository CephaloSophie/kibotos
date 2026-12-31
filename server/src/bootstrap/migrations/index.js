import { migrateBoosters } from './migrateBoosters.js';
import { migrateCategories } from './migrateCategories.js';
import { migrateGoals } from './migrateGoals.js';
import { migrateIdentifiers } from './migrateIdentifiers.js';
import { migratePrices } from './migratePrices.js';
import { migrateUserSearch } from './migrateUserSearch.js';

/**
 * Les migrations de données, dans leur ordre de passage à chaque démarrage.
 *
 * Chacune ne fait son travail qu'une fois : elle se reconnaît à ses données
 * (un champ absent) ou à sa marque dans la collection `migrations`. `summary`
 * dit ce qu'elle a changé ; `null` quand il n'y avait rien à faire.
 *
 * En ajouter une : un fichier ici, une ligne à la fin de cette liste.
 */
export const MIGRATIONS = [
  {
    // Valeur retenue = prix source + 60 %, reconnaissable à `basePriceEur`.
    id: 'valeurs',
    run: migratePrices,
    summary: (r) => (r.cards ? `Valeurs recalculées (+60 %) : ${r.cards} carte(s), ${r.items} en collection` : null),
  },
  {
    // « DLR-fr-007/103 », pour les cartes d'avant le lecteur.
    id: 'identifiants',
    run: migrateIdentifiers,
    summary: (r) => (r.series ? `Identifiants de carte : ${r.series} série(s)` : null),
  },
  {
    // Les séries d'avant gardent leurs 10 cartes par lot.
    id: 'boosters-2.0.5',
    run: migrateBoosters,
    summary: (r) => (r.series ? `Booster de 10 cartes gardé : ${r.series} série(s) d'avant la 2.0.5` : null),
  },
  {
    // L'éditeur de Pokémon ; Yu-Gi-Oh!, Panini et Topps ouvertes.
    id: 'categories-2.2.0',
    run: migrateCategories,
    summary: (r) => (r.creees ? `Catégories ouvertes : ${r.creees} (Yu-Gi-Oh!, Panini, Topps)` : null),
  },
  {
    // Nom cherchable, pour la liste des joueurs du back-office.
    id: 'recherche-2.5.0',
    run: migrateUserSearch,
    summary: (r) => (r.users ? `Recherche des comptes : ${r.users} nom(s) préparé(s)` : null),
  },
  {
    // Set principal, master set et master ultra set de Règne Delta et de 30ᵉ Anniversaire.
    id: 'objectifs-2.7.0',
    run: migrateGoals,
    summary: (r) => (r.series.length ? `Objectifs réglés : ${r.series.join(', ')}` : null),
  },
];

/** Passe chaque migration à son tour et annonce celles qui ont changé quelque chose. */
export async function runMigrations(log = console.log) {
  for (const { run, summary } of MIGRATIONS) {
    const message = summary(await run());
    if (message) log(`✔ ${message}`);
  }
}
