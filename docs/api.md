# API

Toutes les routes répondent en JSON. Elles sont servies sous **`/api`**
(web et administration) et, à l'identique, sous **`/api/v1`** (application
mobile, sans `/admin`). Le code est dans `server/src/routes/`.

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
et 2 fichiers pour l'envoi multipart de l'administration.

## Santé

| Méthode | Chemin | Réponse |
|---|---|---|
| GET | `/health` | `{ ok, db, version, uptime, now }` ; 503 si la base ne répond pas. Sert au déploiement pour attendre la nouvelle version |

## Comptes — `routes/auth.js`

| Méthode | Chemin | Corps ou paramètres | Effet |
|---|---|---|---|
| GET | `/auth/config` | | `{ signupOpen, needsSetup }` |
| POST | `/auth/login` | `{ username, password, client: 'web' \| 'mobile' }` | ouvre une session ; web : cookie `Set-Cookie` et `{}`, mobile : `{ token }` sans cookie. Limiteur ; 401 si mauvais identifiants, 403 si désactivé |
| POST | `/auth/register` | `{ username, password, displayName?, email? }` | crée un collectionneur et le connecte ; 403 si inscriptions fermées |
| POST | `/auth/logout` | | ferme la session |
| GET | `/auth/me` | | le compte (`publicUser`) |
| PATCH | `/auth/me` | `{ displayName?, email?, categoryIds?, activeCategoryId? }` | |
| POST | `/auth/password` | `{ currentPassword, newPassword }` | ferme les autres sessions |
| GET | `/auth/sessions` | | appareils connectés |
| DELETE | `/auth/sessions/:id` | | ferme une session |

## Catégories et cartes

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/categories` | catégories publiées, avec pour chacune `series`, `tracked`, `copies`, `followed` |
| GET | `/cards/identify?id=DLR-fr-007/103` | la carte de ce code, sa série et la quantité possédée : la série privée du compte d'abord, puis le catalogue publié ; sinon 404 |

## Séries — `routes/series.js`

| Méthode | Chemin | Paramètres | Effet |
|---|---|---|---|
| GET | `/series` | `q`, `language`, `tracked=true`, `starred=true` (au moins un classeur favori), `status=started\|complete\|empty`, `sort=name\|set\|tracked\|completion\|value\|owned\|recent`, `page`, `limit` (24) | séries visibles, avec l'état du compte |
| GET | `/series/cards/search` | `q` (2 lettres au moins), `limit`, `seriesId` | recherche de cartes pour la fenêtre d'ajout |
| GET | `/series/binders` | | limite de classeurs : `{ used, max, remaining, custom }` |
| GET | `/series/tracked` | | séries suivies (500 au plus), avec l'état du compte |
| POST | `/series/import` | JSON `{ payload, mode, categoryId }` ou multipart (champs `json` et `images`, un ZIP) | importe une **série privée** (`mode` : `merge` ou `replace`) |
| POST | `/series/custom` | `{ name, categoryId, language?, setNumber?, notes?, theme? }` | crée une série privée vide |
| GET | `/series/:id` | | fiche : série, état du compte, compteurs, raretés |
| GET | `/series/:id/deck` | | **mobile** : la série et toutes ses cartes d'un tenant (3 000 au plus, `truncated`) |
| PATCH | `/series/:id` | `tracked`, `notes`, `alias`, `runs`, `runLabels`, `binder`, `accueil`, `goal` (`principal`, `master`, `ultra` ou `null`), `starred` (la liste entière des niveaux favoris), `theme`, `covers` ; `name`, `booster` et `goals` sur une série privée seulement | réglages du compte sur la série ; 409 si la limite de classeurs est atteinte |
| POST | `/series/:id/cards` | `{ name, index?, number?, priceEur?, rarity?, illustrator?, versions?, imageBase64? }` | ajoute une carte à une **série privée** |
| DELETE | `/series/:id` | | supprime une **série privée**, ses cartes et ce que le compte en possède (`items`, `userSeries`) : définitif |
| GET | `/series/:id/cards` | `level`, `goal`, `filter`, `sort`, `dir`, filtres de possession, `page`, `limit` | cartes de la série, possédées ou non |
| GET | `/series/:id/counts` | `level`, `goal` | compteurs par filtre (toutes, possédées, manquantes…) |
| POST | `/series/:id/refresh-stats` | | recalcule les compteurs du compte sur la série |
| GET | `/series/:id/binder` | `rows`, `cols`, `spread`, `transparent`, `level`, `goal`, `page`, `find`, `seek=missing\|owned`, `from`, `dir` | une page (ou double page) de classeur, voir ci-dessous |
| GET | `/series/:id/export` | `images=1` | la série au format d'import (prix **source**) |

**Filtres de possession** (`ownershipFilters`, `query.js`), communs aux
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

**Réponse du classeur** : `series`, `layout` (`rows`, `cols`, `spread`,
`transparent`), `level`, `pageSize`, `pages`, `total`, `page`,
`firstVisible`, `lastVisible`, `slots[]` (`{ page, cards[], ghosts[] }`
ou `{ cover: 'left' | 'right' }`), `nav` (`sheets`, `sheetIndex`, `prev`,
`next`), `found`, `notice`, `pageMap[]` (`{ page, owned, slots, status }`),
`pageStats` (`complete`, `partial`, `empty`). Un fantôme porte `depth` et
`face: 'back' | 'front'` ([regles-metier.md](regles-metier.md#pochettes-transparentes)).

## Collection — `routes/collection.js`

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

## Favoris — `routes/favorites.js`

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

## Mouvements — `routes/movements.js`

| Méthode | Chemin | Corps ou paramètres | Effet |
|---|---|---|---|
| POST | `/movements` | `{ kind: 'trade'\|'gift'\|'sale'\|'loss', outCardId, quantity, inCardId? (échange), priceEur? (vente, 0,10 par défaut), at?, person?, place?, note? }` | retire les exemplaires les plus récents, ajoute la carte reçue |
| GET | `/movements` | `kind`, `seriesId`, `cardId`, `active=true`, `page`, `limit` | historique et totaux |
| DELETE | `/movements/:id` | | **annule** : remet exactement l'état d'avant |

## Inventaire — `routes/inventory.js`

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

## Classeurs — `routes/binders.js`

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/binders/:seriesId/export?images=1` | fichier `kibotos-binder/1` : la série, ses réglages, les cartes possédées et, pour une série privée, sa définition |
| POST | `/binders/import` | `{ binder, mode: 'merge' \| 'add' }` : `merge` complète jusqu'à la quantité du fichier (le recharger deux fois ne double rien) |

## Visuels

| Chemin | Accès |
|---|---|
| `/images/<dossier>/<fichier>` | public, cache 30 jours ; visuels du catalogue |
| `/media/<compte>/<série>/<fichier>` | le propriétaire (session), ou un lien signé `?exp=&sig=` (24 h) pour le mobile |

## Administration — `routes/admin/`

Montée sous `/api/admin` seulement, derrière `requirePermission('admin.access')`
(contributeur au moins). **404 sous `/api/v1` et pour toute session mobile.**
Permissions : [securite.md](securite.md#rôles-et-permissions--authrolesjs).

| Méthode | Chemin | Permission | Effet |
|---|---|---|---|
| GET | `/admin/me` | | le compte et ses permissions |
| GET | `/admin/overview` | | chiffres de l'accueil de l'administration |
| GET | `/admin/audit` | | journal : `actor`, `action`, `type`, `seriesId`, `q`, `from`, `to` ; un contributeur ne voit que ses actions |
| GET | `/admin/audit/actors` | `audit.readAll` | auteurs présents au journal |

**Séries du catalogue** (`series.draft`)

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/admin/series` | `category`, `q`, `mine`, `assigned`, `status`, `sort`, `page` ; chaque série porte ses droits (`rights`) |
| POST | `/admin/series` | crée un brouillon : `categoryId`, `name`, `setNumber`, `language`, `code`, `printedTotal`, `booster`, `goals`, `releaseDate`, `priceSource`, `source`, `notes` |
| POST | `/admin/series/import` | JSON ou multipart (champs `json` et `images`) ; `categoryId`, `mode`, `publish` (super administrateur) |
| GET | `/admin/series/:id` | la série, ses droits, sa validation |
| PATCH | `/admin/series/:id` | fiche, booster et objectifs (`goals`) ; 409 si le code est pris |
| GET | `/admin/series/:id/goals` | `{ goals, counts, cards: [{ index, number, name, rarity, versions }] }` : de quoi régler les objectifs carte par carte |
| DELETE | `/admin/series/:id` | brouillon, ou publiée par le super administrateur |
| POST | `/admin/series/:id/submit` | `{ assignedTo, message? }` : envoi en validation |
| POST | `/admin/series/:id/withdraw` | retire l'envoi |
| POST | `/admin/series/:id/publish` | publication directe (`series.publish`) |
| GET | `/admin/series/:id/cards` | `q`, `rarity`, `missing`, `sort`, `page` |
| POST | `/admin/series/:id/cards` | ajoute une carte |
| PATCH / DELETE | `/admin/series/cards/:cardId` | modifie ou retire une carte |
| PATCH | `/admin/series/:id/prices` | prix en masse ; `card.price` si la série est publiée |
| GET | `/admin/series/:id/history` | journal de la série |

**Catégories**

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/admin/categories` | `status` |
| POST | `/admin/categories` | `name`, `slug`, `description`, `publisher`, `icon`, `color`, `order` ; `publish` (super administrateur) ou `assignedTo` + `message` (proposition) |
| PATCH / DELETE | `/admin/categories/:id` | |
| POST | `/admin/categories/:id/submit` · `/withdraw` · `/publish` | |

**Validations**

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/admin/reviews/reviewers` | `type`, `review` : qui peut valider cet envoi |
| GET | `/admin/reviews` | `box=assigned` (par défaut : ce qu'on m'a confié) `\|sent\|all`, `status`, `type` ; avec `all`, un contributeur ne voit que ses envois |
| GET | `/admin/reviews/:id` | |
| POST | `/admin/reviews/:id/approve` | `{ comment? }` : publie |
| POST | `/admin/reviews/:id/reject` | `{ comment }` (obligatoire) |
| POST | `/admin/reviews/:id/reassign` | `{ assignedTo, comment? }` |

**Comptes et réglages** (`user.manage`)

| Méthode | Chemin | Effet |
|---|---|---|
| GET | `/admin/users/roles` | rôles et libellés |
| GET | `/admin/users` | `q`, `role`, `status`, `page` |
| POST | `/admin/users` | crée un compte |
| PATCH | `/admin/users/:id` | `role`, `status`, `displayName`, `maxBinders` ; on ne change pas son propre rôle, on ne se désactive pas, il reste toujours un super administrateur actif |
| POST | `/admin/users/:id/password` | nouveau mot de passe ; ferme ses sessions |
| GET / PATCH | `/admin/settings` | `{ maxBinders }` : classeurs par compte, par défaut |

## Essayer l'API à la main

Sur la **base de test** seulement :

```sh
MONGO_DB=pokedex_test PORT=4100 node server/src/index.js &
# Connexion en client mobile : on récupère un jeton, sans cookie.
TOKEN=$(curl -s -X POST http://127.0.0.1:4100/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"<compte>","password":"<mot de passe>","client":"mobile"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s http://127.0.0.1:4100/api/v1/series/binders -H "Authorization: Bearer $TOKEN"
```
