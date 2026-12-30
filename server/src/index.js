// Le .env se charge avant tout le reste : les modules sont importés ensuite,
// dynamiquement, pour lire une configuration déjà complète.
try { process.loadEnvFile(new URL('../../.env', import.meta.url)); } catch { /* optionnel */ }

const { connect, close } = await import('./db.js');
const { createApp } = await import('./app.js');
const { migratePrices } = await import('./migrate-prices.js');
const { migrateIdentifiers } = await import('./identifiers.js');
const { migrateBoosters } = await import('./migrate-boosters.js');
const { migrateCategories } = await import('./migrate-categories.js');
const { migrateGoals } = await import('./migrate-goals.js');
const { ensureDefaultCategory, legacyDataReport } = await import('./migrate-multiuser.js');

const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || '127.0.0.1';

try {
  await connect();
  console.log(`✔ MongoDB connecté (base « ${process.env.MONGO_DB || 'pokedex'} »)`);

  await ensureDefaultCategory();

  // Filet de sécurité : une copie de chaque collection avant chaque session.
  try {
    const { autoBackup } = await import('../../scripts/backup.mjs');
    const saved = await autoBackup();
    if (saved) console.log(`✔ Sauvegarde : ${saved.users} compte(s), ${saved.cards} carte(s), ${saved.copies} exemplaire(s)`);
  } catch (err) {
    // Une sauvegarde manquée ne doit jamais empêcher le démarrage.
    console.warn('⚠ Sauvegarde automatique impossible :', err.message);
  }

  // Valeur retenue = prix source + 60 %. Conversion unique, reconnaissable
  // à « basePriceEur » : elle ne peut pas s'appliquer deux fois.
  const prices = await migratePrices();
  if (prices.cards) {
    console.log(`✔ Valeurs recalculées (+60 %) : ${prices.cards} carte(s), ${prices.items} en collection`);
  }

  // Identifiant de carte (« DLR-fr-007/103 ») : une fois, pour les cartes d'avant.
  const identifiers = await migrateIdentifiers();
  if (identifiers.series) console.log(`✔ Identifiants de carte : ${identifiers.series} série(s)`);

  // Booster par série (2.0.5) : les séries d'avant gardent leurs 10 cartes par lot. Une fois.
  const boosters = await migrateBoosters();
  if (boosters.series) console.log(`✔ Booster de 10 cartes gardé : ${boosters.series} série(s) d'avant la 2.0.5`);

  // Catégories (2.2.0) : l'éditeur de Pokémon, et Yu-Gi-Oh!, Panini, Topps ouvertes. Une fois.
  const categories = await migrateCategories();
  if (categories.creees) console.log(`✔ Catégories ouvertes : ${categories.creees} (Yu-Gi-Oh!, Panini, Topps)`);

  // Objectifs (2.5.0) : set principal, master set et master ultra set de Règne Delta et de 30ᵉ Anniversaire. Une fois.
  const goals = await migrateGoals();
  if (goals.series.length) console.log(`✔ Objectifs réglés : ${goals.series.join(', ')}`);

  // Données du prototype sans propriétaire : on prévient, sans rien toucher.
  const legacy = await legacyDataReport();
  if (legacy.total) {
    console.warn(`⚠ ${legacy.total} élément(s) sans propriétaire (prototype mono-utilisateur).`);
    console.warn('  Rattachez-les à un compte : npm run setup:admin -- --username <identifiant>');
  }
} catch (err) {
  console.error('✖ MongoDB injoignable :', err.message);
  console.error('  Démarrez la base avec « npm run db:up » (Docker) puis relancez.');
  process.exit(1);
}

const server = createApp().listen(PORT, HOST, () => {
  console.log(`✔ Kibôtos sur http://${HOST}:${PORT}  ·  administration : http://${HOST}:${PORT}/admin`);
});

let stopping = false;
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (stopping) return;
    stopping = true;
    server.close(async () => {
      await close().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
