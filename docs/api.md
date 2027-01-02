# API

Toutes les routes répondent en JSON. Elles sont servies sous **`/api`**
(web) et, à l'identique, sous **`/api/v1`** (application
mobile). Chaque module de `server/src/modules/` déclare les siennes dans son
`<module>.routes.js`, et `server/src/app/app.js` les monte.

## Conventions

| Sujet | Règle |
|---|---|
| Authentification | cookie `kibotos_session` (web) ou `Authorization: Bearer <jeton>` (mobile). Toutes les routes l'exigent, sauf `GET /health`, `GET /auth/config`, `POST /auth/login`, `POST /auth/register` |
| Catégorie active | en-tête `X-Kibotos-Category: <id>` (ou `?category=<id>`) ; absent : toutes les collections du compte |
| Écriture par cookie | doit venir du même site (`Sec-Fetch-Site`, sinon `Origin`) : sinon 403 |
| Pagination | `?page=1&limit=48` (200 au plus) ; réponse `{ data, meta: { page, limit, total, pages, hasPrev, hasNext } }` |
| Erreur | `{ error: "message en français", details?: [...], needSeries?: true }` |
| 401 | pas de session (le web renvoie alors à la vitrine) |
| 403 | droits insuffisants, ou écriture d'un autre site |
| 404 | ressource absente **ou invisible pour ce compte** |
| 409 | conflit : doublon, limite de classeurs, limite de séries privées, code déjà pris |
| Identifiants | les `_id` MongoDB, en chaîne de 24 caractères hexadécimaux ; un identifiant mal formé répond 400 |
| Dates | ISO 8601 en entrée et en sortie |

Plafonds de corps : 2 Mo en JSON, 400 Mo pour les routes d'import
(`/import`, `/series/:id/cards`, `/cards/:id`, `/cards/:id/image`), 300 Mo
et 2 fichiers pour l'envoi multipart du back-office.

## Santé

| Méthode | Chemin | Réponse |
|---|---|---|
| GET | `/health` | `{ ok, db, backup, version, uptime, now }` ; 503 si la base ne répond pas. `backup` : `ok`, `late` (deux jours sans copie) ou `off`. Sert au déploiement pour attendre la nouvelle version |

## Comptes — `auth/auth.routes.js`

| Méthode | Chemin | Corps ou paramètres | Effet |
|---|---|---|---|
| GET | `/auth/config` | | `{ signupOpen, needsSetup }` |
| POST | `/auth/login` | `{ username, password, client: 'web' \| 'mobile' }` | ouvre une session ; web : cookie `Set-Cookie` et `{}`, mobile : `{ token }` sans cookie. Limiteur ; 401 si mauvais identifiants, 403 si désactivé |
| POST | `/auth/register` | `{ username, password, displayName?, email? }` | crée un collectionneur et le connecte ; 403 si inscriptions fermées |
| POST | `/auth/logout` | | ferme la session |
| GET | `/auth/me` | | le compte (`publicUser`) |
| PATCH | `/auth/me` | `{ displayName?, email?, categoryIds?, activeCategoryId? }` | |
| DELETE | `/auth/me` | `{ password, username }` | supprime le compte et tout ce qu'il possède, sans retour (`eraseAccount.js`) ; 400 si l'un des deux est faux. Limiteur, partagé avec `/auth/password` |
| POST | `/auth/password` | `{ currentPassword, newPassword }` | ferme les autres sessions |
| GET | `/auth/sessions` | | appareils connectés |
| DELETE | `/auth/sessions/:id` | | ferme une session |

## Catégories et cartes

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/categories` | catégories publiées, avec pour chacune `series`, `tracked`, `copies`, `followed` |
| GET | `/cards/identify?id=DLR-fr-007/103` | la carte de ce code, sa série, la quantité possédée et les tirages tenus : la série privée du compte d'abord, puis le catalogue publié ; sinon 404. Aussi par `number=007/103&names=<lignes du haut, une par ligne>`, ou `series=<id>&index=<n>` |

## Séries — `series/series.routes.js`

| Méthode | Chemin | Paramètres | Effet |
|---|---|---|---|
| GET | `/series` | `q`, `language`, `tracked=true`, `starred=true` (au moins un classeur favori), `status=started\|complete\|empty`, `sort=name\|set\|tracked\|completion\|value\|owned\|recent`, `page`, `limit` (24) | séries visibles, avec l'état du compte |
| GET | `/series/cards/search` | `q` (2 lettres au moins), `limit`, `seriesId` | recherche de cartes pour la fenêtre d'ajout |
| GET | `/series/binders` | | limite de classeurs : `{ used, max, remaining, custom }` |
| GET | `/series/tracked` | | séries suivies (1 000 au plus), avec l'état du compte |
| PATCH | `/series/binders` | `{ binders: [{ id, level? }], binder: { place?, rows?, cols?, … } }` (1 à 1 000) | le même réglage pour plusieurs classeurs, jamais l'ordre de leurs pochettes (`arrangements` refusé, 400) ; rend `{ data: [{ id, level, binder }] }` ; 404 si aucun n'est au compte |
| POST | `/series/import` | JSON `{ payload, mode, categoryId }` ou multipart (champs `json` et `images`, un ZIP) | importe une **série privée** (`mode` : `merge` ou `replace`) |
| POST | `/series/custom` | `{ name, categoryId, language?, setNumber?, notes?, theme? }` | crée une série privée vide |
| GET | `/series/:id` | | fiche : série, état du compte, compteurs, raretés |
| GET | `/series/:id/deck` | | **mobile** : la série et toutes ses cartes d'un tenant (3 000 au plus, `truncated`) |
| PATCH | `/series/:id` | `tracked`, `notes`, `alias`, `runs`, `runLabels`, `binder` et `binders: { "2": {…} }` (ce que la demande tait reste ; `null` revient à l'ordinaire), `accueil`, `goal` (`principal`, `master`, `ultra` ou `null`), `starred` (la liste entière des niveaux favoris), `theme`, `covers` ; `name`, `booster` et `goals` sur une série privée seulement | réglages du compte sur la série ; 409 si la limite de classeurs est atteinte |
| POST | `/series/:id/cards` | `{ name, index?, number?, priceEur?, rarity?, illustrator?, versions?, imageBase64? }` | ajoute une carte à une **série privée** |
| DELETE | `/series/:id` | | supprime une **série privée**, ses cartes et ce que le compte en possède (`items`, `userSeries`) : définitif |
| GET | `/series/:id/cards` | `level`, `goal`, `filter`, `sort`, `dir`, filtres de possession, `page`, `limit` | cartes de la série, possédées ou non |
| GET | `/series/:id/counts` | `level`, `goal` | compteurs par filtre (toutes, possédées, manquantes…) |
| POST | `/series/:id/refresh-stats` | | recalcule les compteurs du compte sur la série |
| GET | `/series/:id/binder` | `rows`, `cols`, `spread`, `transparent`, `level`, `goal`, `page`, `find`, `seek=missing\|owned`, `from`, `dir` | une page (ou double page) de classeur, voir ci-dessous |
| POST | `/series/:id/binder/arrange` | `{ action, level?, goal? }` et, selon `action` : `move` `{ from, to }`, `blank` et `page` `{ pocket, on }`, `lead` `{ count }`, `reset` | range le classeur à la main ; une pochette est un nombre qui part de 0. Rend `{ level, binder }` |
| GET | `/series/:id/export` | `images=1` | la série au format d'import (prix **source**) |

**Filtres de possession** (`ownershipFilters`, `collection/domain/ownershipQuery.js`), communs aux
listes de cartes : `filter=all|owned|missing|duplicates|favorites|tagged`,
`favorite`, `tag`, `rarity`, `version`, `priceMin`, `priceMax`, `q`,
`acquiredFrom`, `acquiredTo`, `minCopies`. Tris : `sort=index|price|name|acquired|quantity|rarity|series`,
`dir=asc|desc`.

**Objectifs** : une série porte `goals[]` (`{ key, name, short, note, range,
versions, cards, total, owned, missing, completion, levels[] }`) et `goal`,
celui que le compte poursuit. Avec `?goal=<clé>`, `/cards`, `/counts` et
`/binder` ne gardent que ses cartes ; chacune porte `goalNeed` (tirages
demandés), `goalHave` (tenus) et `goalMissing` (à trouver), et
`filter=missing` rend aussi les cartes possédées dont un tirage manque.
Dans le deck, une carte porte `versions`, `held` (`{ Standard: 2, Reverse: 1 }`)
et `goals` (`[{ k, v? }]`).

**Réponse du classeur** : `series`, `layout` (le classeur entier : `rows`,
`cols`, `spread`, `transparent`, `sheets`, `pageColor`, `binding`, `order`,
`sides`, `printings`, `place`), `arrangement` (ce qui s'écarte des numéros), `level`, `pageSize`, `pages`, `total`, `page`,
`firstVisible`, `lastVisible`, `slots[]` (`{ page, cards[], ghosts[] }`
ou `{ cover: 'left' | 'right' }`), `nav` (`sheets`, `sheetIndex`, `prev`,
`next`), `found`, `notice`, `pageMap[]` (`{ page, owned, slots, status, incomplete? }`),
`pageStats` (`complete`, `partial`, `empty`). Un fantôme porte `depth` et
`face: 'back' | 'front'` ([regles-metier.md](regles-metier.md#pochettes-transparentes)).

## Carnet d'échange — `tradebook/tradebook.routes.js`

| Méthode | Chemin | Paramètres | Effet |
|---|---|---|---|
| GET | `/tradebook` | | une ligne par série suivie ou possédée, sans ses cartes ; `stamp` change dès que la collection, les réglages ou le catalogue de la série changent |
| GET | `/tradebook/cards` | `series=<id>,<id>…` (1 à 40) | toutes leurs cartes, chacune en **liste** dans l'ordre de `columns` (`index`, `number`, `name`, `image`, `priceEur`, `pocket`, `quantity`, `held`, `wanted`, `printings`, `spare`, `spares`), les zéros de la fin en moins ; `pockets`, `volumes`, `volumePages` pour situer la pochette |

## Collection — `collection/collection.routes.js`

| Méthode | Chemin | Paramètres ou corps | Effet |
|---|---|---|---|
| GET | `/collection/cards` | filtres de possession, `seriesId`, `setNumber`, `sort`, `dir`, `page`, `limit` | cartes possédées (« Mes cartes ») |
| GET | `/collection/summary` | | totaux du compte |
| GET | `/collection/tags` | | étiquettes et leur nombre |
| GET | `/collection/duplicates/facets` | | séries et nombres d'exemplaires des doublons |
| GET | `/collection/resolve` | `ref`, `seriesId?` | « 51/103 », « DLR 51 », « 51 » ou un nom → la carte ; 400 `needSeries` si ambigu |
| GET | `/collection/cards/:cardId` | | une carte, ses exemplaires, ses listes |
| PATCH | `/collection/cards/:cardId` | `{ quantity?, acquiredAt?, tags?, favoriteIds?, note?, versions? }` | `versions: { Reverse: 1 }` : une de mes cartes est une reverse, sans changer la quantité |
| POST | `/collection/cards/:cardId/increment` | `{ delta, acquiredAt?, note?, version? }` | +1 ou −1 (−n retire les plus récents) |
| DELETE | `/collection/cards/:cardId` | | retire **tous** les exemplaires de la carte |
| PATCH | `/collection/cards/:cardId/copies/:copyId` | `{ acquiredAt?, note?, condition?, version? }` | un exemplaire |
| DELETE | `/collection/cards/:cardId/copies/:copyId` | | un exemplaire |
| POST | `/collection/batches` | `{ lines: [{ cardId, quantity, acquiredAt?, note?, version? }], note? }` | **un lot** : 200 lignes au plus, refusé en entier si une série dépasse son booster |
| GET | `/collection/batches` | `page`, `limit` | lots récents |
| GET | `/collection/batches/:id` | | un lot |
| PATCH | `/collection/batches/:id/lines/:lineId` | `{ quantity?, acquiredAt?, note?, cardId? }` | corrige une ligne (refusé seulement si elle alourdit un lot déjà trop lourd) |
| DELETE | `/collection/batches/:id/lines/:lineId` | | retire les exemplaires de la ligne |
| DELETE | `/collection/batches/:id` | | annule tout le lot |
| GET | `/collection/export` | `download=1` | la collection au format `pokedex-collection/1` |
| GET | `/collection/template` | | un modèle de fichier |
| POST | `/collection/import` | `{ payload, mode: 'merge' \| 'replace' }` | **refusé en entier** si le format n'est pas déclaré ou si une ligne est fausse |
| POST | `/collection/bulk` | `{ text, mode, setNumber? }` | saisie en texte, une carte par ligne, 2 000 lignes au plus |

## Favoris — `favorites/favorites.routes.js`

| Méthode | Chemin | Corps | Effet |
|---|---|---|---|
| GET | `/favorites` | | listes, avec leur nombre de cartes et leur valeur |
| POST | `/favorites` | `{ name, color?, emoji? }` | 100 listes au plus |
| PATCH | `/favorites/:id` | `{ name?, color?, emoji?, order? }` | |
| DELETE | `/favorites/:id` | | la liste ; les cartes restent |
| POST | `/favorites/:id/cards/:cardId` | `{ remove? }` | ajoute ou retire une carte possédée |

## Tableaux de bord et compteurs

| Méthode | Chemin | Paramètres | Effet |
|---|---|---|---|
| GET | `/board` | `seriesId`, `favorite` ou `tag` | **le** tableau de bord (collection, série ou liste) : mesures, pièces maîtresses, répartitions, acquisitions dans le temps |
| GET | `/stats` | | totaux par série |
| GET | `/stats/rarities` | | répartition par rareté |
| POST | `/stats/recompute` | | recalcule tous les compteurs du compte |

## Mouvements — `movements/movements.routes.js`

| Méthode | Chemin | Corps ou paramètres | Effet |
|---|---|---|---|
| POST | `/movements` | `{ kind: 'trade'\|'gift'\|'sale'\|'loss', outCardId, quantity, inCardId? (échange), outVersion?, inVersion? (tirages), priceEur? (vente, 0,10 par défaut), at?, person?, place?, note? }` | retire les exemplaires les plus récents (un tirage en double d'abord, ou celui de `outVersion`), ajoute la carte reçue |
| GET | `/movements` | `kind`, `seriesId`, `cardId`, `active=true`, `page`, `limit` | historique et totaux |
| DELETE | `/movements/:id` | | **annule** : remet exactement l'état d'avant |

## Inventaire — `inventory/inventory.routes.js`

| Méthode | Chemin | Paramètres ou corps | Effet |
|---|---|---|---|
| GET | `/inventory/overview` | | synthèse : en classeur, supplémentaires… |
| GET | `/inventory/series` | `q`, `tracked`, `known`, `owned` (`true`/`false`), `sort`, `page` | une ligne par série |
| GET | `/inventory/cards` | `scope=all\|binder\|extras\|singles\|duplicated`, `seriesId`, `favorite`, `tag`, `q`, `sort`, `page` | cartes à vérifier |
| GET | `/inventory/issues` | | anomalies : erreur, attention, info |
| POST | `/inventory/sessions` | `{ scope: 'binder'\|'extras'\|'all', seriesId? }` | ouvre un pointage (2 000 lignes au plus) |
| GET | `/inventory/sessions` | | pointages |
| GET | `/inventory/sessions/:id` | | un pointage |
| PATCH | `/inventory/sessions/:id/lines/:lineId` | `{ counted }` | compte une ligne |
| POST | `/inventory/sessions/:id/confirm-rest` | | les lignes non comptées sont conformes |
| POST | `/inventory/sessions/:id/close` | `{ apply }` | clôture ; `apply: true` : les manques sortent en **pertes** (annulables) |
| POST | `/inventory/sessions/:id/abandon` | | abandonne |

## Classeurs — `binders/binders.routes.js`

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/binders/:seriesId/export?images=1` | fichier `kibotos-binder/1` : la série, ses réglages, les cartes possédées et, pour une série privée, sa définition |
| POST | `/binders/import` | `{ binder, mode: 'merge' \| 'add' }` : `merge` complète jusqu'à la quantité du fichier (le recharger deux fois ne double rien) |

## Visuels

| Chemin | Accès |
|---|---|
| `/images/<dossier>/<fichier>` | public, cache 30 jours ; visuels du catalogue |
| `/media/<compte>/<série>/<fichier>` | le propriétaire (session), ou un lien signé `?exp=&sig=` (24 h) pour le mobile |

## Économie — `economy/economy.routes.js`

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/economy` | diamants, VIP, classeurs et leur capacité, scans du jour, cycle de récompenses, boutique |
| POST | `/economy/connexion` | les diamants du jour, une seule fois ; rappelée, `granted: 0` |
| POST | `/economy/binders` | `{ modelId, opId, price }` : diamants → classeur |
| POST | `/economy/purchases` | `{ offerId, opId, price }` : offre payée en diamants |
| GET | `/economy/scans` | ce qui reste aujourd'hui |
| POST | `/economy/scans` | `{ scanId }` : déclare un scan ; 409 `limite-scans` |
| GET | `/economy/operations` | le grand livre du compte |

`opId` et `scanId` sont tirés par le client (8 à 80 caractères) : la même
valeur renvoyée ne compte qu'une fois. `price` est le prix **affiché** : s'il a
changé, l'achat est refusé. Règles : [backoffice/economie.md](backoffice/economie.md).

## Canal de service — `backoffice/service.routes.js`

**Ni sous `/api`, ni sur le port public** : `http://127.0.0.1:4010/service`,
avec `X-Kibotos-Service-Key` et `X-Kibotos-Actor`
([backoffice/architecture.md](backoffice/architecture.md)). Les droits de
l'auteur sont revérifiés (`auth/domain/roles.js`).

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/health` · `/overview` · `/audit` | état, chiffres, journal du catalogue |
| GET, POST | `/series` | liste avec les droits (`rights`) ; crée un brouillon |
| POST | `/series/import` | JSON, ou multipart (`json`, `images`) |
| GET, PATCH, DELETE | `/series/:id` | une série |
| POST | `/series/:id/submit` · `/withdraw` · `/publish` | circuit de validation ; `assignedTo` porte le validateur entier, choisi par le back-office |
| GET, POST | `/series/:id/cards` | `q`, `rarity`, `missing`, `sort`, `page` ; ajoute une carte |
| PATCH, DELETE | `/series/cards/:cardId` | modifie ou retire une carte |
| PATCH | `/series/:id/prices` | prix en masse |
| GET | `/series/:id/goals` | `{ goals, counts, cards }` : de quoi régler les objectifs carte par carte ; ils s'enregistrent par `PATCH /series/:id { goals }` |
| GET | `/series/:id/history` | journal de la série |
| GET, POST, PATCH, DELETE | `/categories` · `/categories/:id` | catégories ; `/submit`, `/withdraw`, `/publish` |
| GET, POST | `/reviews` · `/reviews/:id` | envois ; `/approve`, `/reject` (commentaire exigé), `/reassign` |
| GET, POST, PATCH | `/players` · `/players/:id` | joueurs ; `/password`, `/grants`, `/operations` |
| GET, PUT | `/economy` · `/economy/publication` | révision en vigueur ; en reçoit une nouvelle |
| GET | `/economy/days` · `/economy/summary` | agrégats du jour, chiffres d'ensemble |

## Essayer l'API à la main

Sur la **base de test** seulement :

```sh
KIBOTOS_ENV=test node server/src/index.js &
# Connexion en client mobile : on récupère un jeton, sans cookie.
TOKEN=$(curl -s -X POST http://127.0.0.1:4100/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"<compte>","password":"<mot de passe>","client":"mobile"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s http://127.0.0.1:4100/api/v1/series/binders -H "Authorization: Bearer $TOKEN"
```
