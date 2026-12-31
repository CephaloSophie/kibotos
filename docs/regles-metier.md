# Règles métier

Les règles fixées par l'architecte, **avec l'endroit du code qui les tient**
et le test qui les vérifie. Leur énoncé de référence est dans `CLAUDE.md`
(sections indiquées) : ce document dit comment elles sont programmées.
Une règle ne se change que sur décision de l'architecte.

Les chemins sont donnés à partir de `server/src/modules/`. Une règle est une
fonction **pure** dans un dossier `domain/` : elle se lit et se teste sans base
ni serveur.

## Compteurs (CLAUDE.md § 5 et § 8)

| Mesure | Ce qu'elle compte | Une carte détenue 3 fois compte |
|---|---|---|
| `ownedQty` | exemplaires au total | 3 |
| `ownedDistinct` | cartes différentes | 1 |
| `singles` | cartes en un seul exemplaire | 0 |
| `duplicatedCards` | cartes détenues plus d'une fois | 1 |
| `duplicatedCopies` | **leurs exemplaires, tous comptés** | 3 |
| `extraCopies` | exemplaires au-delà du premier | 2 |
| `missing` | catalogue − cartes différentes | |

```
ownedQty      = singles + duplicatedCopies
ownedDistinct = singles + duplicatedCards
extraCopies   = ownedQty − ownedDistinct
```

- **Calcul** : `buildStats()` (`series/domain/stats.js`), à partir d'un histogramme des
  quantités ; stocké dans `userSeries.stats` par
  `refreshUserSeriesStats()` (`series/services/userStats.js`) après chaque écriture.
- **Le piège** : « exemplaires en double » (`duplicatedCopies`) compte
  *tous* les exemplaires des cartes en double, pas seulement les
  supplémentaires. C'est voulu. Pour « ce dont on peut se séparer »,
  afficher `extraCopies`.
- **Vérifié par** `collection.test.js` (l'exemple de l'architecte : 25
  exemplaires en double sur 4 cartes, et les égalités ci-dessus) et
  `mobile.test.js` (sur un deck).

## Niveaux : une série faite plusieurs fois (§ 6)

- `userSeries.runs` : 1 à 20 (`MAX_LEVELS`).
- Le **niveau N** = les cartes détenues **au moins N fois**. Le 1ᵉʳ
  exemplaire garnit le classeur 1, le 2ᵉ le classeur 2… **Rien n'est
  affecté ni stocké par exemplaire** : tout se déduit de `quantity`.
- **Serveur** : `buildLevels()` (`series/domain/levels.js`) produit `levels[]` ;
  `levelFields(level)` (`collection/domain/ownershipQuery.js`) calcule, dans une agrégation,
  `levelQty = max(0, quantity − (N − 1))` ; `parseLevel()` borne le niveau
  demandé.
- **Mobile** : le deck est présenté au niveau n par le noyau
  (`qty = max(0, quantité − (n − 1))`, la vraie quantité dans `qtyTotale`).
- **Invariant** : `Σ levels[].owned = ownedQty`, vérifié par `domain.test.js`,
  `collection.test.js` et `mobile.test.js`.

## Objectifs d'une série

« Finir » une série veut dire trois choses. Le back-office dit, série par
série, lesquelles existent et **quelles cartes** chacune demande ; chaque
collectionneur choisit celle qu'il poursuit, ou aucune.

| Clé | Nom | L'idée courante |
|---|---|---|
| `principal` | Set principal | les cartes du total imprimé (n° 1 à 103 sur 103) |
| `master` | Master set | toutes les cartes numérotées, secrètes comprises, **et** la reverse de chaque carte qui en a une |
| `ultra` | Master ultra set | le master set et tous les tirages spéciaux |

**Aucun éditeur ne définit ces mots** ; les collectionneurs non plus ne sont
pas d'accord entre eux. Kibôtos n'impose donc rien : un objectif est une
liste de cartes et de tirages, modifiable dans le back-office.

- `cards` : `*` ou des **positions** (`1-103, 141`), pas des numéros : deux
  cartes d'une série peuvent porter le même numéro.
- `versions` : `null` — la carte compte une fois, quel que soit le tirage ;
  une liste, ou `*` — **chaque** tirage demandé que la carte a compte un
  point. Une carte sans reverse n'en réclame pas.
- **Tirage d'un exemplaire** : `items.copies[].version`. Un exemplaire dont
  on n'a rien dit vaut le premier tirage de sa carte : les saisies
  antérieures comptent sans migration.
- **Dans un lot**, le tirage se choisit à la saisie (2.8.0) : une ligne par
  tirage, mais une seule carte pour le booster. Retaper une carte ajoute un
  exemplaire ordinaire, jamais une reverse de plus ; ajouter un exemplaire
  à une ligne « Reverse » de l'historique, lui, en ajoute une.
- **Niveaux** : les tirages ne se comptent qu'au classeur 1. Au classeur
  n ≥ 2, un objectif compte ses cartes, une fois chacune.
- Un objectif **ne change aucun compteur** des sections précédentes : il
  s'ajoute à côté (`stats.goals`). Une série sans objectif, ou un
  collectionneur qui n'en poursuit aucun, voit tout comme avant.
- Le classeur d'un objectif ne contient que ses cartes : les pages se
  resserrent, dans l'ordre des positions. **Une pochette = une carte**,
  toujours : une reverse manquante se marque sur la pochette, elle n'en
  occupe pas une seconde.

Réglages posés par la 2.7.0 (`migrateGoals.js`), sources du 30 décembre
2026 :

| Série | Set principal | Master set | Master ultra set |
|---|---|---|---|
| Règne Delta (DLR) | 103 | 141 cartes + 87 reverses = **228** | + 6 tirages spéciaux = **234** |
| 30ᵉ Anniversaire (30C) | 128 | 158 numérotées ; pas de reverse | + 3 Mew RGB + 30 Collection Classique = **191** |

- Cartes, raretés et reverses de Règne Delta concordent avec TCGdex
  (`tcgdex/cards-database`, licence MIT, relevé `9558b1b`). Le total 228 est
  **calculé** (141 + 87) : aucun site ne l'écrit.
- 30C : certains guides comptent 199, avec huit énergies au tampon du 30ᵉ
  anniversaire, rangées dans une autre série (MEE 009 à 016) et absentes de
  Kibôtos ; d'autres mettent la Collection Classique dans le master set.

**Code** : `goals.js`, `goalRanges.js`, `goalProgress.js` et `goalQuery.js`
(`modules/series/domain/`), `printings.js` (`modules/collection/domain/`).
**Vérifié par** `goals.test.js`. L'écran du back-office :
[backoffice/modules.md](backoffice/modules.md#les-objectifs-dune-série).

## Classeurs favoris

`userSeries.starred` : les niveaux marqués d'un cœur. Un favori par
**classeur**, autant qu'on veut, sur le web comme sur le mobile ; il range le
classeur en tête de la bibliothèque et sous le filtre « Favoris ». À ne pas
confondre avec les listes de cartes favorites, ni avec le classeur de
l'accueil (l'étoile, un seul par collection). **Vérifié par**
`classeurs-favoris.test.js`.

## Valeur d'une carte (§ 10)

```
priceEur (valeur retenue) = basePriceEur (prix source) × 1,6, arrondi au centime
```

- **Code** : `PRICE_MARKUP` et `marketPrice()` dans `cards/domain/pricing.js`,
  recopiés dans `client/src/features/cards/domain/marketPrice.js` pour
  l'affichage d'une saisie. **Vérifié par** `domain.test.js`.
- **Tout** calcule sur `priceEur` : carte, série, niveau, lot, doublons,
  inventaire, tableaux de bord. `basePriceEur` ne s'affiche que sur la
  fiche d'une carte.
- L'**import** applique la formule (`series/domain/importedDocuments.js`) ; l'**export d'une série
  rend le prix source** (sinon chaque aller-retour multiplierait la valeur) ;
  une carte saisie à la main est majorée comme les autres.
- `migratePrices.js` (`server/src/bootstrap/migrations/`) a converti les anciennes données une fois ; il se
  reconnaît à l'absence de `basePriceEur`.

## Exemplaires : ajouter, retirer

- **Seules primitives** : `addCopies()` et `removeCopies()`
  (`collection/services/copies.js`). Aucune route n'écrit `items.quantity`
  directement : `quantity` est **toujours** `copies.length` (`recompute()`).
- **On retire les plus récents d'abord** : le premier exemplaire obtenu
  garnit le classeur, on cède les doubles.
- Un exemplaire garde sa provenance : `batchId`, `lineId` (lot),
  `movementId` (échange). Annuler un lot ou un mouvement retire exactement
  ces exemplaires.
- Une ligne sans exemplaire est supprimée par `persist()`.

## Lots et booster (§ 18 « Booster »)

- Un **lot** (`POST /collection/batches`) compte **200 lignes au plus**
  (`collection/services/createBatch.js`).
- Chaque série a son **booster** : `series.booster = { size, countRepeats }`.
  `boosterOf()` rend le booster effectif (`null` → 50, répétitions non
  comptées) ; `parseBooster()` valide une saisie (1 à 50).
- **Poids d'un lot pour une série** : `boosterLoad(lines, countRepeats)` =
  ses cartes différentes, ou tous ses exemplaires si `countRepeats`.
- `checkBoosters()` (`collection/services/checkBoosters.js`) refuse le lot **en entier,
  avant toute écriture**, si une série dépasse son booster, série par série
  dans un lot mêlé. Une correction de ligne n'est refusée que si elle
  **alourdit** un lot déjà trop lourd : un booster abaissé après coup ne
  bloque pas les anciens lots.
- Côté client, la fenêtre d'ajout s'arrête d'elle-même (`useBoosters()`
  sur le web, `KB.booster` sur le mobile), mais **le serveur fait foi**.
- Les séries d'avant la 2.0.5 ont 10 cartes différentes
  (`migrateBoosters.js`).
- **Vérifié par** `booster.test.js`, `migrate-boosters.test.js`.

## Limite de classeurs (§ 18)

- **Un classeur = une série suivie faite une fois** : classeurs occupés =
  `Σ runs` des séries suivies (`binders/services/binderQuota.js`).
- Limite : `users.maxBinders` si posé, sinon le défaut
  (`settings` `comptes.maxBinders`, 3 au départ, 1 à 1 000).
- `assertBinderRoom()` répond **409 avant toute écriture** si un
  changement **augmente** les classeurs au-delà de la limite (suivre une
  série, monter `runs`). Une baisse passe toujours ; abaisser la limite ne
  retire rien.
- Une série **importée** sans classeur libre entre quand même, **sans être
  suivie**, avec un `warning` : les cartes ne se perdent jamais.
- Deux demandes simultanées du même compte passent l'une après l'autre : la
  seconde voit ce que la première a fait.
- **Vérifié par** `binder-quota.test.js`.

## Visibilité (§ 18 « Séries privées »)

- Une série est **visible** si elle est publiée au catalogue
  (`ownerId: null, status: 'published'`), ou si elle appartient au compte
  (`visibleSeriesFilter()`, `series/domain/visibility.js`).
- Invisible → **404**, jamais 403 : on ne confirme pas qu'elle existe.
- Un brouillon du catalogue n'est visible que dans le back-office.
- Les visuels d'une série privée sont dans `storage/<compte>/<série>/`,
  servis par `/media` au seul propriétaire (ou par lien signé).
- **Vérifié par** `api.test.js` (« séries privées et isolement ») et
  `mobile.test.js`.

## Couvertures des classeurs (§ 7)

- Classeur 1 : `userSeries.theme` ; classeur n ≥ 2 :
  `userSeries.covers[n] = { theme, title, show[], layout }`.
- Le serveur ne connaît que les **clés** (`BINDER_THEMES`, `COVER_LAYOUTS`,
  `COVER_FIELDS` dans `binders/domain/covers.js`) et refuse toute autre valeur
  (`parseCovers()`). Les couleurs sont dans
  `client/src/features/binders/domain/binderThemes.js` et,
  pour le mobile, dans un bloc **généré** de `kb.js`
  (`node mobile/app/tools/couvertures.mjs`).
- `null` = couleur automatique, déduite de l'identifiant de la série
  (`autoThemeKey()`), tirée des douze couleurs d'origine. Classeur n ≥ 2
  sans choix : la couleur de la série décalée de (n − 1) × 5 crans.
- **Vérifié par** `binder-themes.test.js` : les trois listes de clés
  concordent, et chaque couverture passe les seuils de contraste.

## Classeur et pochettes (§ 9)

- `GET /series/:id/binder` : `rows` × `cols` (1 à 6), `spread` 1 ou 2.
- **Double page** (`sheetFor()`) : la page 1 seule à droite, le carton de
  couverture à sa gauche ; puis 2-3, 4-5… ; si la dernière page tombe à
  gauche, le dos du classeur ferme la double page.
- L'ordre est celui des numéros (`index`) : un classeur ne se trie pas. Il se
  **range**, à la main, comme le vrai (ci-dessous).
- `goal` : le classeur d'un objectif ne contient que ses cartes ; une page est
  complète quand il ne reste rien à y trouver, tirages compris.
- `pageMap` et `pageStats` (`complete`, `partial`, `empty`) sont calculés à
  chaque réponse.

### Le classeur comme le vrai

`planPockets()` (`binders/domain/pocketPlan.js`) dit quelle carte est dans
quelle pochette ; tout le reste — pages, recherche, prochaine manquante,
carnet, téléphone — en part. Une **pochette** est un nombre qui part de 0 et
court d'une page à l'autre.

- Les cartes placées à la main (`placed`) gardent leur pochette ; les autres se
  suivent dans ce qui reste, sautent les pochettes laissées vides (`blanks`) et
  commencent une page neuve quand on l'a demandé (`breaks`).
- **Feuilles** : une feuille, deux pages. Quand la série déborde, elle continue
  dans un **second tome**, dont les pages recommencent à 1 (`volumeOf`).
- **Une seule face garnie** : les cartes ne vont que sur les pages de droite.
- **Tirages** : une pochette par carte ; ou la reverse à côté (`beside`), ou
  toutes les reverses à la fin (`end`). Au classeur 1 seulement : au-delà, un
  tirage n'est rangé nulle part.
- **Un rangement par objectif** : celui du master set ne dérange pas celui du
  set principal.
- **Un réglage par classeur** : le deuxième suit le premier tant qu'on n'y a pas
  touché, sauf l'endroit où il est rangé.
- Ranger ne touche **à aucune carte possédée** ni à aucun compteur.
- La même règle court sur le téléphone, recopiée par
  `mobile/app/tools/regles.mjs`.
- **Vérifié par** `pocket-plan.test.js` et `physical-binder.test.js`.

### Pochettes transparentes

Une pochette a deux faces : la page P et la page P+1 sont les deux côtés de
la même feuille, colonnes inversées. `seeThroughPosition()`
(`binders/domain/binderLayout.js`) cherche ce qu'on voit au travers d'une pochette vide :

- page **impaire** : on regarde vers les pages suivantes ; **paire** : vers
  les précédentes ;
- à chaque feuille traversée, les colonnes s'inversent une fois sur deux, et
  la face change : profondeur **impaire** = le **dos** de la carte,
  **paire** = son **recto** ;
- on s'arrête à la première pochette garnie ; rien jusqu'au bord : noir.

La réponse porte `slots[].ghosts[]` (`{ card, depth, face }`). Le web
efface et floute selon la profondeur (`GhostPocket.jsx`) ; le mobile applique la même règle dans le noyau
(`KB.classeur`). Exemples chiffrés : `CLAUDE.md` § 9, tous
**vérifiés par** `domain.test.js` ; le mobile en a la copie générée.

## Ce qu'on cherche, ce qu'on échange

`tradeNeeds()` (`tradebook/domain/tradeNeeds.js`), pour une série faite `runs`
fois :

- **Je cherche** : un exemplaire par classeur, et chacun des tirages que
  l'objectif demande. Une carte détenue quatre fois peut encore manquer en
  Reverse ; une carte hors de l'objectif ne se cherche pas.
- **J'échange** : ce qui reste une fois les classeurs garnis. Le premier garde
  un exemplaire de chaque tirage demandé, les suivants une carte chacun : une
  reverse qui complète un master set n'est jamais « en trop ».
- « En trop » n'est donc **ni** `duplicatedCopies` **ni** `extraCopies`
  (§ 5 et § 8 de `CLAUDE.md`), qui ne savent rien des classeurs faits plusieurs
  fois ; c'est `quantité − classeurs` quand l'objectif ne demande aucun tirage.
- **Vérifié par** `tradebook.test.js`.

## Mouvements (§ 12)

- `KINDS` (`movements/domain/kinds.js`) : `trade` (seul à faire **entrer** une
  carte, `needsIn`), `gift`, `sale` (`DEFAULT_SALE_PRICE` = 0,10 €),
  `loss`.
- On **retire d'abord** ; si la collection ne suit pas, rien n'est ajouté.
- **Quel tirage part** (`outVersion`) : celui qu'on désigne, sinon un tirage
  détenu en double d'abord, le plus récent (`splitCopies`). **Quel tirage
  arrive** : `inVersion`, sinon la carte ordinaire.
- **Annuler** (`DELETE /movements/:id`) remet exactement l'état d'avant : le
  mouvement garde les exemplaires partis (`out.copies`) et, si c'étaient les
  derniers, les étiquettes, favoris et note de la carte (`out.lost`). La carte
  reçue repart, les exemplaires entrés par ce mouvement d'abord.
- **On vérifie avant de retirer** : si la carte cédée ne peut plus revenir
  (retirée du catalogue), l'annulation est refusée et rien ne bouge.
- Un mouvement d'avant la 2.8.0 n'a pas gardé ses exemplaires : ils reviennent
  à la date du mouvement, sans leur note.
- Le client confirme avant d'écrire (`MovementModal.jsx` ; feuille
  « Céder cette carte » sur le mobile).
- **Vérifié par** `collection.test.js` (« échanges et sorties »).

## Inventaire (§ 11)

Pour une série faite `R` fois :

| Mesure | Définition |
|---|---|
| en classeur | `Σ min(quantité, R)` = `Σ levels[n].owned` pour n ≤ R |
| supplémentaires | `Σ max(0, quantité − R)` |

- Les deux s'additionnent à `ownedQty`.
- **Pointage** : `POST /inventory/sessions` fige ce que l'application croit
  détenir (`scope` : `binder`, `extras`, `all` ; 2 000 lignes au plus),
  l'utilisateur compte, puis clôture : `apply: true` fait sortir chaque
  manque comme un mouvement `loss` (annulable) ; sinon les écarts restent
  ouverts et remontent dans `GET /inventory/issues`.
- **Vérifié par** `domain.test.js` (les deux mesures) et `collection.test.js`
  (« pointage »).

## Import de collection (§ 13)

- Un fichier doit se déclarer `"format": "pokedex-collection/1"`
  (`COLLECTION_FORMAT`, `collection/domain/collectionFormat.js`) ; sinon il est **refusé en
  entier, avant toute écriture**, avec le détail des erreurs. C'est ce qui
  empêche un export de série d'écraser la collection.
- `validateCollectionPayload()` : `quantity` entier 1–999, dates valides,
  `tags` et `favorites` en tableaux de chaînes, `ref` obligatoire (ou
  `number` + `setNumber`).
- Une référence saisie à la main passe par `parseCardRef()`
  (`cards/domain/cardReference.js`) : « 51/103 », « 103-51 », « DLR 51 »,
  « 51 » ou un nom.
- **Vérifié par** `domain.test.js` et `collection.test.js` (« import de la
  collection »).

## Circuit de validation (§ 18)

`draft` → envoi → `pending` → `published` ou `rejected`.

| Qui modifie | Statut |
|---|---|
| super administrateur | toujours |
| validateur assigné (avec `series.review`) | `pending` |
| auteur, ou `drafts.editAny` | `draft`, `rejected` |
| personne d'autre | `published` (sauf super administrateur) |

- Un envoi est **assigné à une personne précise**, de rang strictement
  supérieur à l'auteur, au moins administrateur (super administrateur pour
  une catégorie) : `canReview()` (`auth/domain/roles.js`).
- **Personne ne valide son propre envoi**, même un super administrateur.
- Un refus exige un commentaire. Approuver publie la série **et ses
  cartes** (`cards.published = true`).
- Une série sans carte ne s'envoie ni ne se publie.
- Chaque étape écrit au journal (`audit()`) et dans `reviews.history`.
- **Code** : le module `server/src/modules/review/`. **Vérifié par** `api.test.js` (« circuit de
  validation d'une série », « rôles », « catégories »).

## Diamants, VIP, scans et capacité des classeurs

Règles : [backoffice/economie.md](backoffice/economie.md). Code :
le module `economy/` et `binders/services/binderQuota.js`. Vérifié par `economy.test.js`.

## Classeur de l'accueil (§ 18)

`userSeries.accueil` = le niveau du classeur sur lequel le mobile s'ouvre.
**Un seul par compte et par catégorie** : le poser sur une série le retire
des autres. Refusé (400) sur une série non suivie ; retiré quand la série
cesse d'être suivie. **Vérifié par** `categories-accueil.test.js`.

## Identifiant de carte (§ 19)

`cards.identifier` = `<CODE>-<langue>-<numéro imprimé>`, par exemple
`DLR-fr-007/103` (`cardIdentifier()`, `cards/domain/cardIdentifier.js`). Recalculé pour
toute la série à chaque écriture du catalogue (`refreshSeriesCatalog`).
L'index n'est **pas unique** : deux séries privées peuvent porter le même
code. `GET /cards/identify` cherche d'abord dans les séries du compte.
**Vérifié par** `identifiers.test.js`.
