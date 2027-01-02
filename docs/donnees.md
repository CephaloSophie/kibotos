# Modèle de données

Une base MongoDB par environnement ([environnements.md](environnements.md)) :
`pokedex` en local, `kibotos` en ligne, `pokedex_test` pour les essais ; et des
bases jetables `kibotos_autotest_<pid>` pour `npm test`. Pas d'ODM : le
pilote officiel (`mongodb` 7), et des collections décrites ici. Les index
sont créés au démarrage par `ensureIndexes()` (`server/src/core/database/indexes.js`), qui
retire aussi les index du prototype mono-utilisateur (`LEGACY_INDEXES`), et les
règles que MongoDB vérifie par `ensureSchemas()` (« Ce que MongoDB vérifie », plus bas).

> **Règle absolue.** `items`, `batches`, `favorites`, `userSeries`,
> `movements`, `inventories` et les comptes ne se suppriment **jamais** sans
> l'accord explicite de l'architecte dans le message courant. MongoDB est
> en standalone : aucune récupération n'est possible. Sauvegardez avant
> toute écriture (`npm run backup`).

## Vue d'ensemble

```
categories 1──n series 1──n cards
                  │            │
                  │            └──n items ──n favorites (items.favoriteIds)
                  │                   │
users 1──n userSeries (une par série)  │
  │ 1──n items (une par carte) ────────┘
  │ 1──n batches, movements, inventories, favorites, sessions
  │
reviews ─── cible une série ou une catégorie du catalogue
auditLogs ─ une ligne par écriture de l'équipe sur le catalogue
```

Toutes les dates sont des `Date` BSON. Une **signature** est l'objet figé
`{ _id, username, displayName, role }` d'un compte au moment de l'action
(`actorOf()`, `modules/audit/services/audit.js`) : elle reste lisible si le compte change de
nom.

## Comptes

### `users`

| Champ | Type | Sens |
|---|---|---|
| `username` | chaîne | identifiant, `^[a-z0-9][a-z0-9._-]{2,31}$`, unique |
| `displayName` | chaîne | nom affiché, 60 caractères |
| `email` | chaîne, facultatif | unique quand présent |
| `passwordHash` | chaîne | scrypt (`auth/domain/passwords.js`) ; **jamais** renvoyé par l'API |
| `role` | `user` · `editor` · `admin` · `superadmin` | voir [securite.md](securite.md) |
| `status` | `active` · `disabled` · `deleting` | un compte désactivé est déconnecté sur-le-champ ; `deleting` : suppression en cours, reprise chaque minute si un arrêt l'a coupée |
| `categoryIds` | ObjectId[] | les collections choisies (Pokémon, One Piece…) |
| `activeCategoryId` | ObjectId ou `null` | la collection affichée ; `null` = toutes |
| `maxBinders` | entier ou absent | limite de classeurs propre au compte ; absent = le défaut |
| `createdAt`, `updatedAt`, `passwordChangedAt`, `lastLoginAt` | dates | |

Index : `uniq_username`, `uniq_email` (partiel), `role_status`, `created`.

Ce que l'API montre d'un compte : `publicUser()` (`users/domain/publicUser.js`), qui ajoute
`roleLabel` et `permissions`.

### `sessions`

| Champ | Sens |
|---|---|
| `tokenHash` | SHA-256 du jeton ; **le jeton n'est jamais stocké** |
| `userId` | le compte |
| `client` | `web` · `mobile` · `api` |
| `userAgent`, `ip` | pour « Appareils connectés » |
| `createdAt`, `lastSeenAt`, `expiresAt` | session glissante (30 jours par défaut) |

Index : `uniq_token`, `user_seen`, et `ttl_expires` : MongoDB efface lui-même
les sessions expirées.

## Catalogue partagé

### `categories`

| Champ | Sens |
|---|---|
| `name` (60), `slug` (unique), `description` (300) | |
| `publisher` (60) | l'éditeur : The Pokémon Company, Konami… |
| `icon` (8 caractères, un emoji), `color` (`#rrggbb`), `order` | |
| `status` | `draft` · `pending` · `published` · `rejected` |
| `review`, `rejection` | validation en cours, dernier refus |
| `createdBy`, `updatedBy`, `publishedBy` + dates | signatures |

Seules les catégories **publiées** sont proposées aux collectionneurs.

### `series`

| Champ | Sens |
|---|---|
| `categoryId` | la catégorie |
| `ownerId` | `null` = **catalogue** ; sinon série **privée** de ce compte |
| `setNumber` | code court, `^[A-Za-z0-9_-]{1,16}$` (« 103 », « OP01 ») |
| `code` | code imprimé (« DLR »), en majuscules |
| `language` | « FR », « EN »… |
| `name` | nom officiel, 120 caractères |
| `printedTotal`, `releaseDate`, `source`, `priceSource`, `pricesUpdatedAt`, `notes` | fiche |
| `logo`, `imageBaseDir` | chemin du logo ; dossier des visuels |
| `booster` | `{ size: 1–50, countRepeats }` ou `null` (= 50, répétitions non comptées) |
| `goals` | objectifs réglés dans le back-office : `[{ key: principal\|master\|ultra, cards: '*' ou '1-103, 141' (positions), versions: null, liste ou '*', note }]` ([règles](regles-metier.md#objectifs-dune-série)) |
| `goalCounts` | `{ principal: { cards, total } … }`, recalculé par `syncSeriesGoals` |
| `status` | `draft` · `pending` · `published` · `rejected` (une série privée est toujours `published`) |
| `totalCards`, `catalogValueEur` | ce que la série dit d'elle-même, recalculé par `refreshSeriesCatalog` |
| `review` | `{ _id, assignedTo, submittedBy, submittedAt }` pendant une validation |
| `rejection` | `{ by, at, comment }` après un refus |
| `createdBy`, `updatedBy`, `publishedBy`, `createdAt`, `updatedAt`, `publishedAt` | signatures et dates |

Index : `uniq_owner_cat_set_lang` (unique : un code par propriétaire,
catégorie et langue), `visible_cat_name`, `visible_name`,
`visible_cat_release`, `admin_status`, `admin_author`.

### `cards`

| Champ | Sens |
|---|---|
| `seriesId`, `categoryId` | |
| `ownerId`, `published` | **recopiés de la série** : la recherche se fait sans jointure |
| `setNumber`, `seriesCode`, `seriesName` | recopiés de la série |
| `index` | position dans la série (1, 2, 3…), unique par série |
| `number` | numéro imprimé (« 007/103 ») |
| `identifier` | `DLR-fr-007/103` (`cards/domain/cardIdentifier.js`), recalculé avec la série |
| `name`, `searchName` | nom, et nom sans accents en minuscules (`normalize()`) |
| `rarity`, `illustrator` | |
| `versions[]` | les tirages qui existent (« Standard », « Reverse »…) ; le **premier** est celui d'un exemplaire dont on n'a rien dit |
| `goals[]` | **recopié de la série** : `[{ k: 'principal' }, { k: 'master', v: ['Standard', 'Reverse'] }]` ; `v` seulement si l'objectif demande au moins deux tirages de la carte |
| `basePriceEur` | **prix source** |
| `priceEur` | **valeur retenue** = prix source + 60 % (`marketPrice()`) |
| `currency` | « EUR » |
| `image` | chemin relatif (`images/…` ou `media/…`), qui est aussi son adresse |
| `remoteImage`, `sourceUrl`, `sourceId`, `extra` | provenance |
| `createdAt`, `createdBy`, `updatedAt`, `updatedBy` | |

Index : `uniq_series_index`, `series_price`, `series_name`,
`visible_search` (`ownerId, published, categoryId, searchName`), `rarity`,
`identifier` (`identifier, ownerId`, **non unique** : un brouillon ou une
série privée peut reprendre le code d'une série publiée).

### `reviews`

Une validation : l'envoi d'une série ou d'une catégorie du catalogue à une
personne précise.

| Champ | Sens |
|---|---|
| `type` | `series` · `category` |
| `targetId`, `label` | la cible et son nom au moment de l'envoi |
| `status` | `pending` · `approved` · `rejected` · `withdrawn` |
| `submittedBy`, `submittedAt`, `message` | |
| `assignedTo` | le validateur (signature) |
| `decidedBy`, `decidedAt`, `comment` | la décision ; un refus exige un commentaire |
| `history[]` | `{ at, by, action, to?, comment }` : envoi, réassignation, décision |

Index : `status_assignee`, `submitter`, `target`.

### `auditLogs`

Le journal du catalogue et des joueurs, **jamais purgé**. Le back-office a le sien, pour ses propres réglages.

| Champ | Sens |
|---|---|
| `at`, `actor` (signature, `null` pour une migration) | |
| `action` | `series.update`, `card.price`, `review.reassign`, `user.update`… (liste dans `ACTIONS`, `backoffice/front/src/app/shared/models/audit-labels.ts`) |
| `target` | `{ type, id, label, seriesId }` |
| `changes[]` | `{ field, before, after }`, calculé par `diff()` |
| `comment`, `meta` | |

Index : `at`, `actor_at`, `target_at`, `series_at`, `action_at`.

## Ce qu'un compte possède

Chaque document porte `userId`, et **chaque index commence par `userId`**.

### `userSeries` — ce qu'un compte fait d'une série

Une ligne par (compte, série), créée dès qu'il la suit ou en possède une
carte.

| Champ | Sens |
|---|---|
| `userId`, `seriesId` | unique ensemble |
| `categoryId`, `name`, `setNumber`, `code`, `language`, `totalCards`, `custom` | **recopiés de la série** (`seriesMirror`) pour trier « Mes séries » sans jointure |
| `tracked`, `trackedAt` | la série est dans « Mes séries » |
| `alias` | surnom libre |
| `runs` | nombre de fois que la série est faite, 1 à 20 |
| `runLabels` | `{ "2": "Reverse" }` : nom de chaque niveau |
| `theme` | couverture du classeur 1 (une des 24 clés, ou une couleur exacte `#c0392b`), `null` = automatique |
| `covers` | `{ "2": { theme, layout, title, show[] } }` : couverture des classeurs suivants |
| `binder` | le classeur 1 tel qu'il est : `{ rows, cols (1–6), spread (1 ou 2), transparent }`, et ce qui s'écarte d'un classeur ordinaire : `sheets` (1–200), `pageColor`, `binding` (`rings`, `sewn`), `order` (`columns`), `sides` (1), `printings` (`beside`, `end`), `place`, `showEmpty`, `markComplete`, `arrangements` (`normalizeBinder`, `binders/domain/physicalBinder.js`) |
| `binder.arrangements` | un rangement par objectif (`all` : toute la série) : `{ blanks: [pochettes laissées vides], breaks: [cartes qui commencent une page], placed: { "12": pochette, "12:Reverse": pochette } }` |
| `binders` | `{ "2": {…} }` : les classeurs suivants, quand ils diffèrent du premier (`binderAtLevel`) |
| `accueil` | niveau du classeur d'accueil du mobile, ou `null` ; un seul par compte et catégorie |
| `goal` | l'objectif poursuivi (`principal`, `master`, `ultra`), `null` = toute la série |
| `starred` | classeurs favoris : les niveaux marqués d'un cœur (`[1, 3]`) |
| `notes` | |
| `stats` | compteurs (ci-dessous), recalculés après chaque écriture |

`stats` (`buildStats()`, `series/domain/stats.js`) : `ownedDistinct`, `ownedQty`,
`singles`, `duplicatedCards`, `duplicatedCopies`, `extraCopies`, `missing`,
`completion` (en %), `valueEur`, `duplicatedValueEur`, `catalogValueEur`,
`maxCopies` et `levels[]` = `{ level, owned, missing, completion }` pour
chaque niveau. `stats.goals[<clé>]` = `{ cards, total, owned, missing,
completion, levels[] }` : l'avancement de chaque objectif, à côté de ces
compteurs, qu'il ne change jamais.

Index : `uniq_user_series`, `user_tracked`, `user_cat_tracked`, `series`.

### `items` — une ligne par carte possédée

| Champ | Sens |
|---|---|
| `userId`, `cardId` | unique ensemble |
| `seriesId`, `categoryId`, `setNumber` | pour filtrer sans jointure |
| `card` | **instantané** de la carte (`cardSnapshot()`) : nom, `searchName`, numéro, index, rareté, illustrateur, `priceEur`, `basePriceEur`, image, versions, objectifs, code et nom de la série |
| `copies[]` | un exemplaire daté : `{ _id, acquiredAt, note, batchId, lineId, movementId, condition?, version? }` |
| `copies[].version` | le tirage de l'exemplaire ; absent = le premier de `card.versions` |
| `quantity` | **toujours** `copies.length` |
| `firstAcquiredAt`, `lastAcquiredAt` | du plus ancien et du plus récent exemplaire |
| `tags[]`, `favoriteIds[]`, `note` | |
| `createdAt`, `updatedAt` | |

Une ligne dont il ne reste aucun exemplaire est **supprimée** par
`persist()` (`collection/services/copies.js`) : c'est la seule suppression normale,
celle d'une carte qu'on ne possède plus.

Index : `uniq_user_card`, `card`, `user_series`, `user_tags`, `user_favs`,
puis un index par tri de « Mes cartes », avec et sans catégorie :
`user_acquired`, `user_price`, `user_name`, `user_set`, `user_qty`,
`user_cat_acquired`, `user_cat_price`, `user_cat_name`, `user_cat_series`,
`user_cat_qty`. Le `_id` en dernier champ couvre le tri dans les deux sens
et garde une pagination stable.

### `favorites`

`{ userId, name, color, emoji, order, createdAt }`. Trois listes sont créées
avec chaque compte : « Coup de cœur », « À échanger », « Pièces
maîtresses ». 100 listes au plus. Les cartes d'une liste sont dans
`items.favoriteIds`, pas ici.

Index : `uniq_user_name`, `user_order`.

### `batches` — les lots d'ajout

| Champ | Sens |
|---|---|
| `userId`, `createdAt`, `note` | |
| `lines[]` | `{ _id, cardId, seriesId, quantity, version?, acquiredAt, note, previousQuantity, wasNew, card }` ; `version` : le tirage, absent si c'est celui par défaut |
| `totals` | `{ lines, copies, newCards, valueEur }` |

Les exemplaires d'un lot portent `batchId` et `lineId` : annuler une ligne
ou le lot retire exactement ces exemplaires.

Index : `user_created`.

### `movements` — échanges, dons, ventes, pertes

| Champ | Sens |
|---|---|
| `userId`, `categoryId` | |
| `kind` | `trade` · `gift` · `sale` · `loss` |
| `at`, `createdAt` | date du mouvement (automatique), date d'écriture |
| `out` | `{ cardId, seriesId, setNumber, quantity, card }` : ce qui sort ; `versions` : ses tirages, s'ils sont dits ; `copies` et `lost` : de quoi tout remettre à l'annulation, jamais envoyés par la liste |
| `in` | `cardId`… `card` et `versions` de la carte reçue (échange seulement), sinon `null` |
| `person`, `place`, `note` | facultatifs |
| `priceEur` | vente : 0,10 € par défaut |
| `cancelled`, `cancelledAt` | un mouvement annulé remet la collection dans l'état d'avant |

Index : `user_at`, `user_kind_at`, `user_out_card`, `user_in_card`,
`user_out_series`.

### `inventories` — les pointages

| Champ | Sens |
|---|---|
| `userId`, `scope`, `seriesId`, `seriesName` | ce qui est pointé |
| `status` | `open` · `closed` · `abandoned` |
| `startedAt`, `closedAt` | |
| `lines[]` | `{ _id, cardId, seriesId, number, name, index, image, priceEur, quantity, expected, counted, resolved }` |
| `expectedCopies`, `countedCopies` | |
| `applied` | à la clôture : la collection a-t-elle été alignée ? |
| `result`, `note` | |

Index : `user_started`, `user_status_started`.

## Économie

Écrites par le module `server/src/modules/economy/` seulement. Détail et garanties :
[backoffice/donnees.md](backoffice/donnees.md).

| Collection | Contenu | Index |
|---|---|---|
| `wallets` | un document par compte : diamants, VIP, scans, classeurs obtenus | `uniq_user`, `vip` |
| `walletOps` | le grand livre | `uniq_user_op`, `user_at`, `pending` |
| `scanDays` | scans d'un compte pour un jour | `uniq_user_day`, `ttl_expires` |
| `economyDays` | totaux du jour | `_id` = le jour |

`wallets` et `walletOps` sont des **données de joueurs** : jamais supprimées
sans accord.

## Système

| Collection | Contenu |
|---|---|
| `migrations` | `{ _id: <nom>, at }` : les migrations déjà passées (`boosters-2.0.5`, `categories-2.2.0`) |
| `settings` | un document par sujet ; `{ _id: 'comptes', maxBinders }` (l'ancien défaut, 3, tant que le back-office n'a rien publié) ; `{ _id: 'economie', revision, hash, payload }` (la dernière publication reçue) |

## Invariants

Ils sont vérifiés par les tests ; une modification qui les casse est un
défaut, même si l'écran a l'air juste. Les trois premiers le sont aussi par
MongoDB, à chaque écriture.

| Invariant | Où il est tenu |
|---|---|
| `items.quantity === items.copies.length` | `recompute()` (`collection/services/copies.js`) |
| `ownedQty = singles + duplicatedCopies` | `buildStats()` |
| `ownedDistinct = singles + duplicatedCards` | `buildStats()` |
| `extraCopies = ownedQty − ownedDistinct` | `buildStats()` |
| `Σ levels[].owned = ownedQty` | `buildLevels()` |
| `priceEur = round2(basePriceEur × 1,6)` | `marketPrice()` ; l'export rend `basePriceEur` |
| `cards.ownerId`, `cards.published` = ceux de la série | `importSeries`, `publishTarget` |
| `items.card` reflète la carte du catalogue | `syncItemSnapshots()` après chaque retouche |
| `cards.goals` et `items.card.goals` = ce que `series.goals` demande | `syncSeriesGoals()`, à chaque `refreshSeriesCatalog` |
| un seul `userSeries.accueil` non nul par compte et catégorie | `PATCH /series/:id` |
| chaque classeur suivi a un emplacement assez grand, sauf baisse de limite | `binderRoom()` (`binders/services/binderQuota.js`) |
| un `opId` ne compte qu'une fois par compte ; débit et livraison en une écriture | `runOperation()` (`economy/services/wallet.js`) |

### Ce que MongoDB vérifie

`core/database/schemas.js` donne une **règle** à chaque collection qui porte une
donnée d'un compte ou du catalogue : à qui elle est, ce qu'elle compte, les
valeurs d'un statut, et les égalités ci-dessus. Une écriture qui la casse est
refusée (code 121), d'où qu'elle vienne : un défaut du code, un script, une
commande tapée à la main. Le détail d'un champ reste l'affaire de son module.

- Les règles se posent au démarrage, et seulement si elles ont changé.
- **Un document d'avant** qui ne les suivrait pas n'est pas bloqué
  (`validationLevel: moderate`) : `npm run data:check` le montre.
- Changer la règle d'une collection existante demande le droit `collMod`, que le
  rôle `readWrite` n'a pas. Sans lui, le serveur ouvre quand même et le dit au
  journal ; `deploy/README.md` donne la commande.

### Ce qui se vérifie à la demande

`npm run data:check` relit toute la base et n'écrit rien. Il cherche ce qu'une
règle ne peut pas voir, parce que cela lie deux documents
(`modules/integrity/domain/contradictions.js`) : une carte possédée que le
catalogue n'a plus, un compte disparu dont il reste des données, des compteurs
qui ne sont pas le compte des cartes, un propriétaire mal recopié. Il ne répare
rien : ce qu'il montre se regarde avec son propriétaire, après une sauvegarde.

### Aucune lecture d'une collection entière

Une page d'un collectionneur ne lit que ses lignes, quel que soit le nombre de
comptes. `server/test/query-plans.test.js` ouvre chaque page, chaque tri et
chaque filtre, puis demande à MongoDB le plan de chaque requête : une seule
qui lirait une collection entière fait échouer le test. Seules les collections
de quelques lignes communes à tous (`categories`, `settings`) en sont dispensées.

## Migrations de données

Elles vivent dans `server/src/bootstrap/migrations/`, une par fichier, et
passent **au démarrage** (`bootstrap/prepareData.js`), après la sauvegarde
automatique, dans l'ordre de `migrations/index.js`. Chacune est **idempotente** : la relancer ne
change rien.

| Migration | Fichier | Se reconnaît à |
|---|---|---|
| catégorie par défaut (Pokémon) | `modules/categories/services/ensureDefaultCategory.js`, avant la sauvegarde | son `slug` |
| valeur retenue (+60 %) | `migratePrices.js` | la présence de `basePriceEur` |
| identifiants de carte | `migrateIdentifiers.js` | la présence de `identifier` |
| booster de 10 pour les séries d'avant la 2.0.5 | `migrateBoosters.js` | la marque `boosters-2.0.5` |
| éditeurs, Yu-Gi-Oh!, Panini, Topps | `migrateCategories.js` | la marque `categories-2.2.0` |
| objectifs de Règne Delta et du 30ᵉ Anniversaire | `migrateGoals.js` | une marque par série, `objectifs-2.7.0-DLR` et `objectifs-2.7.0-30C` ; ne touche pas une série déjà réglée |
| nom cherchable des comptes | `migrateUserSearch.js` | la présence de `searchName` |
| rapport des données sans propriétaire | `adoptLegacyData.js` → `legacyDataReport` | n'écrit rien ; `npm run setup:admin` les rattache |

Pour en écrire une nouvelle : [contribuer.md](contribuer.md#une-migration-de-données).

## Formats de fichier

| Format | Sert à | Code |
|---|---|---|
| `pokedex-collection/1` | exporter et recharger ce qu'un compte possède ; **refusé en entier** sans cette clé | `modules/collection/domain/collectionFormat.js` ; `README.md`, « Format exigé » |
| JSON de série (+ ZIP ou base64) | importer une série | `modules/series/domain/seriesPayload.js` ; `README.md`, « Importer une série » |
| `kibotos-binder/1` | exporter et recharger un classeur (série privée comprise) | `modules/binders/domain/binderFile.js` |
| sauvegarde de compte | `backups/collection-<compte>-<horodatage>.json`, au format `pokedex-collection/1` | `scripts/backup.mjs`, `server/src/modules/backup/` |
| sauvegarde complète | `backups/raw/`, EJSON de chaque collection | `npm run backup:full` |
