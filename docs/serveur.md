# Le serveur

Node.js 24, Express 4, pilote MongoDB 7, modules ES (`"type": "module"`),
sans TypeScript ni ODM. Tout est dans `server/src/`, rangé en couches ; les
règles entre couches sont vérifiées par `npm run architecture`
([architecture.md](architecture.md#les-couches-et-ce-qui-les-garde)).

```
server/src/
  index.js        démarrage, et rien d'autre
  bootstrap/      ce qui se passe au démarrage : base, sauvegarde, migrations, écoute, arrêt
  app/            app.js (le site et l'API des joueurs) · serviceApp.js (le canal du back-office)
  core/           le socle : aucun métier
    config/       environnement, réglages, version
    database/     connexion, collections, index, identifiants
    http/         respond, HttpError, pagination, en-têtes, CORS, limiteur
    cache/        les agrégats gardés 20 secondes
  modules/<module>/
    <module>.routes.js   les adresses : une ligne par cas d'usage
    services/            un cas d'usage par fichier ; ne connaît pas Express
    domain/              les règles, pures : ni base, ni disque, ni HTTP
    middlewares/         (module auth seulement)
```

## Démarrage

`server/src/index.js`, dans cet ordre :

1. `loadEnvironment()` : le profil de l'environnement, puis `.env`, **avant**
   d'importer le reste ; refuse une base qui n'est pas la sienne
   ([environnements.md](environnements.md)) ;
2. `prepareData()` (`bootstrap/prepareData.js`) : connexion et index,
   catégorie par défaut, **sauvegarde automatique** (un échec prévient et
   n'empêche pas de démarrer), migrations de données
   ([donnees.md](donnees.md#migrations-de-données)), derniers réglages de
   l'économie, opérations coupées par un arrêt ;
3. `listenToPlayers()` : le site et l'API, sur `HOST:PORT` ;
   `listenToBackoffice()` : le canal de service ;
4. `startUpkeep()` : les tâches de fond (compteurs différés, opérations en
   attente) ; `shutdownOnSignal()` : à `SIGINT` ou `SIGTERM`, laisse finir ce
   qui est en cours, cinq secondes au plus.

`npm start` ne lance pas `index.js` directement : `scripts/launch.mjs`
démarre d'abord MongoDB par Docker si besoin (seulement pour la base du port
27019), compile le front s'il a changé, puis lance le serveur
([exploitation.md](exploitation.md)).

## La chaîne d'une requête

`createApp()` (`app/app.js`) monte, dans cet ordre :

| Ordre | Chemin | Middleware | Rôle |
|---|---|---|---|
| 1 | tout | `securityHeaders` | CSP `'self'`, `nosniff`, `DENY`, `Permissions-Policy`… |
| 2 | `/images` | `crossOriginResource`, `appCors`, `express.static` | visuels du catalogue, publics, cache 30 jours |
| 3 | `/media` | `crossOriginResource`, `appCors`, `authenticate`, `media/media.routes.js` | visuels des séries privées, au seul propriétaire |
| 4 | `/api/v1` et `/api` | `appCors` → `authenticate` → `csrfGuard` → `bodyParsers` → `scope` → `apiRouter` | l'API ; un corps n'est lu qu'une fois l'origine vérifiée |
| 5 | `/mobile` | `mobilePageHeaders`, `express.static(mobile/app/www)` | l'application mobile ; HTML et JS sans cache |
| 6 | tout | `express.static(client/dist)` | le front compilé ; HTML sans cache |
| 7 | `/decouvrir` | | `vitrine.html` |
| 8 | `/` | `authenticate` | `index.html` avec session, `vitrine.html` sans ; `Vary: Cookie` |
| 9 | `*` | | `index.html` (le routeur du front décide) |
| 10 | | `apiErrors` | JSON `{ error, details?, needSeries? }` |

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

## Une route, de bout en bout

```js
// modules/movements/movements.routes.js — l'adresse
movementsRoutes.post('/', respond(createMovement, 201));

// modules/movements/services/createMovement.js — le cas d'usage
export async function createMovement({ user, body }) { … return movement; }

// modules/movements/domain/kinds.js — la règle
export const KINDS = { trade: { label: 'Échange', needsIn: true }, … };
```

- **`respond(casDUsage, statut)`** (`core/http/respond.js`) donne au cas
  d'usage `{ user, session, scope, params, query, body, files }` et envoie ce
  qu'il rend. Une exception rejoint `apiErrors`. Les écritures d'un même compte
  y passent l'une après l'autre (`core/http/inTurn.js`).
- Un cas d'usage qui doit poser un cookie, un autre code ou un fichier à
  télécharger rend un **`Reply`** (`core/http/Reply.js`).
- Un cas d'usage se lit donc sans connaître Express, et s'appelle aussi bien
  d'un script que d'un autre module.

## Le socle — `core/`

| Fichier | Rôle |
|---|---|
| `core/config/environment.js` | les cinq environnements : profil, `.env`, contrôles |
| `core/config/config.js` | chaque réglage, lu **à l'appel**, avec son défaut |
| `core/config/version.js` | la version, du `package.json` racine |
| `core/database/connection.js` · `collections.js` | connexion ; `col.<collection>()` |
| `core/database/indexes.js` | `ensureIndexes()` : tous les index |
| `core/database/schemas.js` | `ensureSchemas()` : ce que MongoDB refuse d'écrire |
| `core/database/objectId.js` · `bulkWrite.js` | `oid(valeur, 'libellé')` ; écritures en masse par paquets |
| `core/http/HttpError.js` · `apiErrors.js` | l'erreur prévue ; sa traduction en réponse |
| `core/http/respond.js` · `inTurn.js` · `Reply.js` · `asyncRoute.js` | d'une route à un cas d'usage |
| `core/http/pagination.js` | `pagination()`, `pageMeta()` |
| `core/http/securityHeaders.js` · `appCors.js` · `rateLimiter.js` · `bodyParsers.js` · `seriesUpload.js` | les défenses et les limites de taille |
| `core/cache/statsCache.js` | `cached(clé, calcul)`, `userKey(userId, …)`, `invalidateStats(userId?)` : 20 s |
| `core/numbers.js` · `core/text.js` | arrondis, bornes ; `normalize()`, `escapeRegex()`, `slugify()` |

## Les modules

| Module | Monté sur | Ce qu'il contient |
|---|---|---|
| `auth` | `/api/auth` | connexion, inscription, sessions, mot de passe ; rôles et permissions (`domain/roles.js`) ; `authenticate`, `csrfGuard`, `scope`, `requireAuth`, `requirePermission` |
| `users` | | créer un compte (avec trois listes de favoris), ce que l'API montre d'un compte |
| `categories` | `/api/categories` | les jeux publiés ; cache de 30 s |
| `series` | `/api/series` | liste, fiche, deck, réglages, séries privées, import et export ; **qui voit quoi** (`domain/visibility.js`), niveaux, compteurs, booster |
| `cards` | `/api/cards` | identification par la caméra ; référence, identifiant, prix, instantané d'une carte |
| `collection` | `/api/collection` | cartes possédées, lots, saisie en texte, import et export ; **les seules primitives qui changent un nombre d'exemplaires** (`services/copies.js`) |
| `binders` | `/api/binders`, `/api/series/:id/binder` | classeur page à page, **quelle carte dans quelle pochette** (`domain/pocketPlan.js`), couvertures, limite de classeurs, fichier d'export |
| `integrity` | — | `npm run data:check` : ce qui se contredit dans la base, sans rien corriger |
| `tradebook` | `/api/tradebook` | le carnet d'échange : ce qu'on cherche, ce qu'on peut échanger, et où c'est rangé, pour toutes les séries à la fois |
| `board` | `/api/board`, `/api/stats` | les tableaux de bord |
| `favorites` · `inventory` · `movements` | `/api/<module>` | listes de favoris ; pointages et anomalies ; échanges, dons, ventes, pertes |
| `economy` | `/api/economy` | portefeuille, diamants du jour, scans, boutique, publication reçue |
| `media` | `/media` | visuels : où ils vivent, leur format reconnu à leurs octets, liens signés |
| `backup` | | sauvegardes et restauration, appelées au démarrage et par `scripts/backup.mjs` |
| `review` · `audit` | | circuit de validation ; journal signé |
| `backoffice` | le canal de service | séries, catégories, validations, joueurs, économie, vues d'ensemble, chacun dans son sous-dossier |

Aucun module que voit un joueur n'importe `backoffice` : la règle
`joueurs-sans-back-office` l'interdit.

### Où trouver une fonction

| Vous cherchez | Fichier (dans `server/src/modules/`) |
|---|---|
| une série visible, ou 404 | `series/services/loadSeries.js`, `series/domain/visibility.js` |
| la série telle que la voit un compte | `series/services/userState.js` |
| les compteurs d'un compte | `series/services/userStats.js` |
| ce qui suit une retouche du catalogue | `series/services/catalogStats.js`, `statsQueue.js` |
| ajouter, retirer un exemplaire | `collection/services/copies.js` |
| les filtres et tris de « Mes cartes » | `collection/domain/ownershipQuery.js`, `collectionQuery.js` |
| la place dans les classeurs d'un compte | `binders/services/binderQuota.js` |
| une opération de portefeuille | `economy/services/wallet.js` |
| qui peut modifier une série | `review/domain/editRights.js` |

Règle par règle, avec les tests : [regles-metier.md](regles-metier.md).

## Conventions du code serveur

- **Une route appelle un cas d'usage par `respond()`**, sans logique à elle :
  une exception rejoint `apiErrors` au lieu de laisser la requête pendue.
- **Un cas d'usage par fichier**, du même nom que sa fonction. La fonction
  exportée d'abord, ce qui la sert ensuite.
- **Une erreur prévue est une `HttpError(status, message, extra)`**. Le
  message est en français, montré tel quel à l'utilisateur. `extra` peut
  porter `details` (liste, tronquée à 50) ou `needSeries`.
- **`apiErrors`** (`core/http/apiErrors.js`) traduit aussi : doublon d'index
  (11000) → 409 « Cet élément existe déjà », corps trop gros, JSON
  illisible, erreur de Multer → 400. Toute erreur 500 est journalisée et
  répond « Erreur interne », sans détail.
- **Un identifiant reçu passe par `oid(valeur, 'libellé')`** : 400 lisible
  s'il est mal formé, jamais d'exception du pilote.
- **Une liste paginée répond `{ data, meta }`**, `meta` venant de
  `pageMeta()` : `{ page, limit, total, pages, hasPrev, hasNext }`. Les
  paramètres sont `page` et `limit` (bornés par `pagination()`).
- **Une ressource invisible répond 404, jamais 403** : on ne confirme pas
  qu'elle existe (`series/domain/visibility.js`).
- **Après toute écriture sur une série**, recalculer les compteurs :
  `refreshUserSeriesStats` côté collectionneur, `refreshSeriesCatalog`
  après une retouche du catalogue (il recalcule aussi les identifiants et
  recopie les instantanés).
  Ces deux fonctions vident aussi le cache des agrégats (`core/cache/statsCache.js`) ; une
  écriture qui ne passe pas par elles doit appeler `invalidateStats(userId)`,
  sinon les tableaux de bord restent faux 20 secondes.
- **Toute écriture venue du canal de service** appelle `audit()`, avec les
  changements calculés par `diff()`.
- Commentaires en français, **seulement pour un pourquoi** : une règle
  métier, un choix d'index, un piège.

## Configuration

Toutes les variables sont facultatives. Une variable déjà définie l'emporte,
puis le profil de l'environnement, puis `.env` (voir `.env.example`) :
[environnements.md](environnements.md#doù-vient-un-réglage). `npm run env` montre
ce qui s'applique.

| Variable | Défaut | Effet |
|---|---|---|
| `KIBOTOS_ENV` | `local` | l'environnement : `local`, `dev`, `test`, `recette`, `prod` |
| `MONGO_URL` | `mongodb://127.0.0.1:27019` | adresse de MongoDB |
| `MONGO_DB` | celle du profil | la base |
| `MONGO_POOL` | 20 | connexions ouvertes au plus |
| `PORT`, `HOST` | ceux du profil | écoute |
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
| `KIBOTOS_MAX_STORAGE_MB` | 300 | place des visuels privés d'un compte, en Mo |
| `KIBOTOS_MAX_IMAGE_MB` | 8 | poids d'un visuel |
| `KIBOTOS_MEDIA_SECRET` | tiré au démarrage | secret des liens signés ; sans lui, un lien meurt avec le processus |
| `KIBOTOS_STORAGE_DIR` | `storage/` | visuels des séries privées |
| `KIBOTOS_CLIENT_DIST` | `client/dist` | dossier du front servi (les tests y posent des pages factices) |
| `KIBOTOS_BACKUP_DAYS` | 0 ; 30 en `local` et `prod` | une copie complète par jour, gardée ce nombre de jours |
| `KIBOTOS_AUTO_BACKUP_MAX_USERS` | 20 | comptes sauvegardés au démarrage, au plus |
| `KIBOTOS_SANS_DOCKER` | non | `1` : le lanceur ne démarre jamais Docker (serveur en ligne) |
| `KIBOTOS_ADMIN_PASSWORD` | demandé | mot de passe de `npm run setup:admin` |
| `KIBOTOS_DEPLOY_HOTE`, `KIBOTOS_DEPLOY_DOSSIER`, `KIBOTOS_DEPLOY_DOMAINE` | le serveur de Cephalo Sophie | cible de `npm run deploy` |
| `KIBOTOS_NODE` | Node de nvm sur le serveur | interpréteur de `deploy/ecosystem.config.cjs` |
| `VITE_API_PORT` | 4200 | le serveur que vise Vite en développement |

## Caches en mémoire

Ils sont **par processus** : c'est pourquoi Kibôtos tourne en une seule
instance.

| Cache | Durée | Vidé par |
|---|---|---|
| sessions (`auth/services/sessions.js`) | 15 s, 5 000 entrées | `revokeSession`, `forgetUser` (changement de rôle, désactivation) |
| agrégats des tableaux de bord (`core/cache/statsCache.js`) | 20 s, 10 000 entrées | `invalidateStats(userId)` après une écriture du compte ; `invalidateStats()` (tout) après une retouche du catalogue |
| catégories (`categories/services/categoriesCache.js`) | 30 s | `forgetCategories()` après une écriture du back-office |
| réglages de l'économie (`economy/services/publication.js`) | jusqu'à la publication suivante | une publication reçue ; relus au démarrage |
| limiteur de connexion (`core/http/rateLimiter.js`) | la fenêtre | une connexion réussie remet le compteur à zéro |
| secret des liens signés | la vie du processus | redémarrage, si `KIBOTOS_MEDIA_SECRET` n'est pas posé |
