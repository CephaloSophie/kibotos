// Le .env se charge avant tout le reste : les modules sont importés ensuite,
// dynamiquement, pour lire une configuration déjà complète.
try { process.loadEnvFile(new URL('../../.env', import.meta.url)); } catch { /* optionnel */ }

const { connect, close } = await import('./db.js');
const { createApp } = await import('./app.js');
const { config } = await import('./config.js');
const { createServiceApp, SERVICE_KEY_MIN } = await import('./service.js');
const { loadPublication } = await import('./economy/publication.js');
const { settlePending } = await import('./economy/wallet.js');
const { flushStaleSeries } = await import('./stats-queue.js');
const { migrateUserSearch } = await import('./migrate-users.js');
const { migratePrices } = await import('./migrate-prices.js');
const { migrateIdentifiers } = await import('./identifiers.js');
const { migrateBoosters } = await import('./migrate-boosters.js');
const { migrateCategories } = await import('./migrate-categories.js');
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

  // Nom cherchable des comptes (2.5.0), pour la liste des joueurs du back-office.
  const search = await migrateUserSearch();
  if (search.users) console.log(`✔ Recherche des comptes : ${search.users} nom(s) préparé(s)`);

  // Économie : réglages reçus du back-office, puis opérations coupées par un arrêt.
  const publication = await loadPublication();
  if (publication) console.log(`✔ Réglages de l'économie : révision ${publication.revision}`);
  const settled = await settlePending({ olderThanMs: 0 });
  if (settled.done || settled.abandoned) {
    console.log(`✔ Opérations reprises : ${settled.done} confirmée(s), ${settled.abandoned} abandonnée(s)`);
  }
  // Reprise par la tâche de fond : un recalcul raté n'empêche pas d'ouvrir.
  await flushStaleSeries().catch((err) => console.error('[compteurs]', err));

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
  console.log(`✔ Kibôtos sur http://${HOST}:${PORT}`);
});

// Le back-office a sa propre porte : une autre écoute, sur cette machine seulement.
let service = null;
if (config.serviceKey().length >= SERVICE_KEY_MIN) {
  service = createServiceApp().listen(config.servicePort(), '127.0.0.1', () => {
    console.log(`✔ Canal du back-office sur 127.0.0.1:${config.servicePort()}`);
  });
  // Port déjà pris : le site des joueurs reste ouvert, seul le back-office est privé de Kibôtos.
  service.on('error', (err) => {
    console.error(`✖ Canal du back-office fermé (port ${config.servicePort()}) : ${err.message}`);
  });
  // Un import de série avec ses visuels peut durer plus de cinq minutes.
  service.requestTimeout = 0;
} else {
  console.warn(`⚠ Canal du back-office fermé : KIBOTOS_SERVICE_KEY absente ou de moins de ${SERVICE_KEY_MIN} caractères`);
}

const upkeep = setInterval(() => {
  settlePending().catch((err) => console.error('[opérations]', err));
  flushStaleSeries().catch((err) => console.error('[compteurs]', err));
}, 60_000);
upkeep.unref();

let stopping = false;
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (stopping) return;
    stopping = true;
    clearInterval(upkeep);
    service?.close();
    server.close(async () => {
      await close().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
