# Le serveur

Node.js 24, Express 4, pilote MongoDB 6, modules ES (`"type": "module"`),
sans TypeScript ni ODM. Tout est dans `server/src/`.

## Démarrage

`server/src/index.js`, dans cet ordre :

1. charge `.env` à la racine (`process.loadEnvFile`), **avant** d'importer
   les autres modules : ils lisent leur configuration à l'appel, jamais au
   chargement ;
2. se connecte à MongoDB et crée les index (`db.js` → `ensureIndexes`) ;
3. s'assure que la catégorie par défaut existe ;
4. fait une **sauvegarde automatique** (`scripts/backup.mjs` → `autoBackup`) ;
   un échec n'empêche pas de démarrer ;
5. passe les migrations de données ([donnees.md](donnees.md#migrations-de-données)) ;
6. écoute sur `HOST:PORT` (`127.0.0.1:4000` par défaut) ; s'arrête
   proprement sur `SIGINT` / `SIGTERM`.

`npm start` ne lance pas `index.js` directement : `scripts/launch.mjs`
démarre d'abord MongoDB par Docker si besoin (seulement pour la base locale
du port 27019), compile le front s'il a changé, puis lance le serveur
([exploitation.md](exploitation.md)).

## La chaîne d'une requête

`createApp()` (`app.js`) monte, dans cet ordre :

| Ordre | Chemin | Middleware | Rôle |
|---|---|---|---|
| 1 | tout | `securityHeaders` | CSP `'self'`, `nosniff`, `DENY`, `Permissions-Policy`… |
| 2 | `/images` | `crossOriginResource`, `appCors`, `express.static` | visuels du catalogue, publics, cache 30 jours |
| 3 | `/media` | `crossOriginResource`, `appCors`, `authenticate`, `routes/media.js` | visuels des séries privées, au seul propriétaire |
| 4 | `/api/v1` et `/api` | `appCors` → `bodyParsers` → `authenticate` → `csrfGuard` → `scope` → `apiRouter` | l'API |
| 5 | `/mobile` | `mobilePageHeaders`, `express.static(mobile/app/www)` | l'application mobile ; HTML et JS sans cache |
| 6 | tout | `express.static(client/dist)` | le front compilé ; HTML sans cache |
| 7 | `/decouvrir` | | `vitrine.html` |
| 8 | `/` | `authenticate` | `index.html` avec session, `vitrine.html` sans ; `Vary: Cookie` |
| 9 | `*` | | `index.html` (le routeur du front décide) |
| 10 | | gestionnaire d'erreurs | JSON `{ error, details?, needSeries? }` |

Dans `apiRouter` : `GET /health` (ouvert), `/auth` (connexion et
inscription ouvertes, le reste exige une session), puis **`requireAuth`**
devant toutes les autres routes. Une route
inconnue sous `/api` répond 404 en JSON.

Ce que posent les middlewares sur `req` :

| Propriété | Posée par | Contenu |
|---|---|---|
| `req.user` | `authenticate` | le compte (sans `passwordHash`), ou `undefined` |
| `req.session` | `authenticate` | la session (`client`, `expiresAt`…) |
| `req.authVia` | `authenticate` | `'cookie'`, `'bearer'` ou `null` |
| `req.scope` | `scope` | `{ userId, categoryId }` : le compte et la catégorie active (en-tête `X-Kibotos-Category` ou `?category=`) |

**Toute requête sur des données de collection filtre par
`req.scope.userId`**, et par `req.scope.categoryId` s'il est posé.

## Les modules

### Socle

| Module | Rôle | À connaître |
|---|---|---|
| `config.js` | réglages lus dans l'environnement, **à l'appel** | `VERSION` vient du `package.json` racine |
| `db.js` | connexion, `col.<collection>()`, index | `MONGO_URL`, `MONGO_DB` lus à la connexion |
| `lib.js` | `HttpError`, `asyncRoute`, `oid()`, `normalize()`, `escapeRegex()`, `pagination()` / `pageMeta()`, `marketPrice()`, `cardSnapshot()`, `slugify()`, `clampInt()`, couvertures (`BINDER_THEMES`, `COVER_LAYOUTS`, `COVER_FIELDS`, `parseCovers`), booster (`BOOSTER_MAX`, `boosterOf`, `parseBooster`, `boosterLoad`), `MAX_LEVELS`, `buildLevels`, `buildStats`, `parseCardRef`, `parseLevel` | règles métier pures, sans accès à la base |
| `query.js` | filtres et tris partagés : `FILTERS`, `SORTS`, `ownershipFilters`, `sortStage`, `levelFields`, `ownershipFields`, `collectionMatch`, `collectionSort` | les tris de « Mes cartes » sont alignés sur les index de `items` |
| `security.js` | `securityHeaders`, `mobilePageHeaders`, `appCors`, `crossOriginResource`, `rateLimiter`, `bodyParsers` | corps JSON de 2 Mo, 400 Mo pour les imports |
| `cache.js` | `cached(clé, calcul)`, `userKey(userId, …)`, `invalidateStats(userId?)` : cache de 20 s des agrégats (tableaux de bord, résumés, inventaire, doublons, comptages) | chaque clé commence par le compte ; `refreshUserSeriesStats` le vide pour le compte, `refreshSeriesCatalog` pour tous |

### Comptes et droits (`auth/`)

| Module | Rôle |
|---|---|
| `auth/passwords.js` | scrypt (N = 2¹⁵, r = 8, p = 1), format `scrypt$15$8$1$<sel>$<empreinte>`, `needsRehash`, `passwordProblem` (règles de mot de passe) |
| `auth/sessions.js` | `createSession`, `resolveToken` (cache de 15 s, session glissante touchée toutes les 5 min), `revokeSession`, `revokeUserSessions`, `forgetUser` |
| `auth/roles.js` | `ROLES`, `ROLE_LABELS`, `PERMISSIONS`, `can()`, `permissionsOf()`, `canReview()`, `rank()` |
| `auth/middleware.js` | `authenticate`, `requireAuth`, `requirePermission`, `requireRole`, `csrfGuard`, `scope`, `sessionCookie`, `readCookie` |
| `users.js` | `createUser` (avec trois listes de favoris), `publicUser`, `normalizeUsername`, `USERNAME_RX` |

### Règles du domaine

| Module | Rôle |
|---|---|
| `access.js` | **qui voit quoi** : `visibleSeriesFilter`, `visibleCardsFilter`, `loadVisibleSeries` (404 si invisible), `loadOwnSeries`, `mergeUserState` / `withUserState` (la série telle que la voit un compte), `categoriesById` (cache de 30 s), `attachCategories` |
| `user-stats.js` | compteurs par (compte, série) : `refreshUserSeriesStats(Many)`, `recomputeUserStats`, `recomputeSeriesForAllUsers`, `refreshSeriesCatalog` (après toute retouche du catalogue), `recomputeAllStats`, `seriesMirror`, `USER_SERIES_DEFAULTS` |
| `collection-write.js` | **les seules primitives qui changent un nombre d'exemplaires** : `addCopies`, `removeCopies` (les plus récents d'abord), `removeCopiesOfLine`, `recompute`, `persist`, `loadCard`, `findItem` |
| `binder-quota.js` | limite de classeurs : `binderLimits`, `binderRoom`, `assertBinderRoom` (409), `defaultBinderQuota`, `setDefaultBinderQuota`, `bindersUsed(By)` |
| `workflow.js` | circuit de validation : `canEditSeries`, `assertCanEditSeries`, `eligibleReviewers`, `submitForReview`, `withdrawReview`, `decideReview`, `reassignReview`, `publishDirectly` |
| `audit.js` | `audit(actor, action, target, { changes, comment, meta })`, `actorOf`, `diff` |
| `identifiers.js` | `cardIdentifier` (`DLR-fr-007/103`), `syncSeriesIdentifiers`, `migrateIdentifiers` |

### Fichiers et formats

| Module | Rôle |
|---|---|
| `images.js` | où vivent les visuels : `public/images/` (catalogue) ou `storage/<compte>/<série>/` (privé, `KIBOTOS_STORAGE_DIR`) ; `sniffImage` reconnaît une image à ses octets (un SVG ou un HTML déguisé est refusé) ; `decodeBase64Image`, `writeSeriesImage`, `seriesBackImage` (`dos.webp`) |
| `media-links.js` | liens signés HMAC vers les visuels privés, 24 h, par dossier : `signedImage`, `checkMediaSignature` (`KIBOTOS_MEDIA_SECRET`, sinon tiré au démarrage) |
| `import.js` | `validateSeriesPayload`, `importSeries(payload, zip, mode, { ownerId, categoryId, actor, status, guard })`, `syncItemSnapshots` |
| `collection-io.js` | format `pokedex-collection/1` : `exportCollection`, `validateCollectionPayload`, `importCollectionPayload`, `parseBulkText` (« 001/103 x5 »), `collectionTemplate` |

### Migrations

`migrate-prices.js`, `migrate-users.js`, `migrate-multiuser.js`, `migrate-boosters.js`,
`migrate-categories.js`, et `migrateIdentifiers` dans `identifiers.js`
([donnees.md](donnees.md#migrations-de-données)).

### Les routes

Un fichier par domaine dans `routes/`, chacun exporte un `express.Router()`.
Liste complète : [api.md](api.md).

| Fichier | Monté sur |
|---|---|
| `auth.js` | `/api/auth` |
| `categories.js` | `/api/categories` |
| `series.js` | `/api/series` (le plus gros : liste, fiche, deck, réglages, classeur, export, séries privées) |
| `cards.js` | `/api/cards` (identification par la caméra) |
| `collection.js` | `/api/collection` (cartes possédées, lots, import, export) |
| `favorites.js`, `stats.js`, `board.js`, `inventory.js`, `movements.js`, `binders.js` | `/api/<nom>` |
| `media.js` | `/media` |
| `economy.js` | `/api/economy` |
| `service/index.js` | **le canal de service** (`service.js`), jamais `/api` : `service/series.js`, `categories.js`, `reviews.js`, `players.js`, `economy.js` |

## Conventions du code serveur

- **Une route asynchrone s'enveloppe dans `asyncRoute()`** : une exception
  rejoint le gestionnaire d'erreurs au lieu de laisser la requête pendue.
- **Une erreur prévue est une `HttpError(status, message, extra)`**. Le
  message est en français, montré tel quel à l'utilisateur. `extra` peut
  porter `details` (liste, tronquée à 50) ou `needSeries`.
- **Le gestionnaire d'erreurs** (`app.js`) traduit aussi : doublon d'index
  (11000) → 409 « Cet élément existe déjà », corps trop gros, JSON
  illisible, erreur de Multer → 400. Toute erreur 500 est journalisée et
  répond « Erreur interne », sans détail.
- **Un identifiant reçu passe par `oid(valeur, 'libellé')`** : 400 lisible
  s'il est mal formé, jamais d'exception du pilote.
- **Une liste paginée répond `{ data, meta }`**, `meta` venant de
  `pageMeta()` : `{ page, limit, total, pages, hasPrev, hasNext }`. Les
  paramètres sont `page` et `limit` (bornés par `pagination()`).
- **Une ressource invisible répond 404, jamais 403** : on ne confirme pas
  qu'elle existe (`access.js`).
- **Après toute écriture sur une série**, recalculer les compteurs :
  `refreshUserSeriesStats` côté collectionneur, `refreshSeriesCatalog`
  après une retouche du catalogue (il recalcule aussi les identifiants et
  recopie les instantanés).
  Ces deux fonctions vident aussi le cache des agrégats (`cache.js`) ; une
  écriture qui ne passe pas par elles doit appeler `invalidateStats(userId)`,
  sinon les tableaux de bord restent faux 20 secondes.
- **Toute écriture venue du canal de service** appelle `audit()`, avec les
  changements calculés par `diff()`.
- Commentaires en français, **seulement pour un pourquoi** : une règle
  métier, un choix d'index, un piège.

## Configuration

Toutes les variables sont facultatives. `.env` à la racine (voir
`.env.example`) ; sous PM2, celles de `ecosystem.config.cjs` l'emportent.

| Variable | Défaut | Effet |
|---|---|---|
| `MONGO_URL` | `mongodb://127.0.0.1:27019` | adresse de MongoDB |
| `MONGO_DB` | `pokedex` | base ; `pokedex_test` pour les essais |
| `MONGO_POOL` | 20 | connexions ouvertes au plus |
| `PORT`, `HOST` | 4000, `127.0.0.1` | écoute |
| `KIBOTOS_SERVICE_PORT` | `PORT` + 10 | canal de service du back-office, sur `127.0.0.1` |
| `KIBOTOS_SERVICE_KEY` | vide | sa clé, 32 caractères au moins ; vide, le canal reste fermé |
| `KIBOTOS_SESSION_DAYS` | 30 | durée glissante d'une session |
| `KIBOTOS_COOKIE` | `kibotos_session` | nom du cookie |
| `KIBOTOS_COOKIE_SECURE` | non | cookie `Secure` (à activer derrière HTTPS) |
| `KIBOTOS_SIGNUP` | `open` | `closed` : comptes créés depuis le back-office seulement |
| `KIBOTOS_ALLOWED_ORIGINS` | Vite (5173) | origines admises pour une écriture par cookie, en plus de l'hôte |
| `KIBOTOS_APP_ORIGINS` | `http://localhost`, `https://localhost`, `capacitor://localhost` | origines de l'application native (CORS sans cookie) |
| `KIBOTOS_TRUST_PROXY` | `loopback` | derrière Nginx, pour lire la vraie adresse |
| `KIBOTOS_LOGIN_MAX`, `KIBOTOS_LOGIN_WINDOW_MIN` | 10, 15 | tentatives de connexion par adresse et par fenêtre |
| `KIBOTOS_MAX_PRIVATE_SERIES` | 200 | séries privées par compte |
| `KIBOTOS_MAX_IMAGE_MB` | 8 | poids d'un visuel |
| `KIBOTOS_MEDIA_SECRET` | tiré au démarrage | secret des liens signés ; sans lui, un lien meurt avec le processus |
| `KIBOTOS_STORAGE_DIR` | `storage/` | visuels des séries privées |
| `KIBOTOS_CLIENT_DIST` | `client/dist` | dossier du front servi (les tests y posent des pages factices) |
| `KIBOTOS_AUTO_BACKUP_MAX_USERS` | 20 | comptes sauvegardés au démarrage, au plus |
| `KIBOTOS_SANS_DOCKER` | non | `1` : le lanceur ne démarre jamais Docker (serveur en ligne) |
| `KIBOTOS_ADMIN_PASSWORD` | demandé | mot de passe de `npm run setup:admin` |
| `KIBOTOS_DEPLOY_HOTE`, `KIBOTOS_DEPLOY_DOSSIER`, `KIBOTOS_DEPLOY_DOMAINE` | le serveur de Cephalo Sophie | cible de `npm run deploy` |
| `KIBOTOS_NODE` | Node de nvm sur le serveur | interpréteur de `deploy/ecosystem.config.cjs` |
| `VITE_API_PORT` | 4000 | le serveur que vise Vite en développement |

## Caches en mémoire

Ils sont **par processus** : c'est pourquoi Kibôtos tourne en une seule
instance.

| Cache | Durée | Vidé par |
|---|---|---|
| sessions (`auth/sessions.js`) | 15 s, 5 000 entrées | `revokeSession`, `forgetUser` (changement de rôle, désactivation) |
| agrégats des tableaux de bord (`cache.js`) | 20 s, 10 000 entrées | `invalidateStats(userId)` après une écriture du compte ; `invalidateStats()` (tout) après une retouche du catalogue |
| catégories (`access.js`) | 30 s | `forgetCategories()` après une écriture du back-office |
| réglages de l'économie (`economy/publication.js`) | jusqu'à la publication suivante | une publication reçue ; relus au démarrage |
| limiteur de connexion (`security.js`) | la fenêtre | une connexion réussie remet le compteur à zéro |
| secret des liens signés | la vie du processus | redémarrage, si `KIBOTOS_MEDIA_SECRET` n'est pas posé |
