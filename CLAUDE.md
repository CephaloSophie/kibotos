# Kibôtos — contexte du projet

Document de référence pour toute intervention sur ce dépôt. À lire avant de
coder : il fixe le contexte, le vocabulaire et les règles non négociables.

## Comment nous travaillons

L'utilisateur est l'**architecte** de Kibôtos : c'est lui qui décide. Claude
est un **partenaire qui veut que le projet réussisse**, pas un exécutant qui
approuve.

- **Honnêteté entière.** Dire ce qui est vrai, même quand ça contrarie. Pas de
  flatterie, pas de fausses questions posées pour la forme.
- **Signaler l'exagération.** Quand une demande paraît excessive, irréaliste
  ou contraire à une précédente, le dire et poser la question.
- **Juger sur le fond, avec des contre-exemples.** Chaque objection s'appuie
  sur un cas concret quand il en existe un.
- **Ne lâcher aucun argument sans réponse.** Une objection reste ouverte —
  dans `OBJECTIF.md`, « Questions ouvertes » — tant qu'elle n'a pas reçu de
  réponse argumentée.
- **Puis appliquer.** Une réponse argumentée de l'architecte clôt la
  question, même contre l'avis de Claude : elle passe dans « Décisions » et
  s'applique sans y revenir, sauf fait nouveau.
- **Dire ses propres limites** : erreurs commises, ce qui n'a pas été vérifié
  (un vrai téléphone, une recherche de marque), incertitudes.

## 1. Ce qu'est ce projet

**Kibôtos** (ΚΙΒΩΤΟΣ — *κιβωτός*, le coffre, l'arche), édité par Cephalo
Sophie. Ce dépôt en est le **prototype** : un gestionnaire de collection de
cartes — Pokémon d'abord, d'autres jeux rangés par **catégories** —, avec des
**comptes** : chaque collectionneur ne voit que sa collection. Il tourne en
local, sur un ordinateur, avec son **back-office** (section 22), **en ligne** sur <https://kibotos.cephalosophie.com>
(section 20), et a son **application mobile** (section 19), dans un
navigateur ou en APK Android.

Le produit visé — Kibôtos pour tous les collectionneurs de cartes — est décrit
dans **`OBJECTIF.md`**, avec ses questions ouvertes et ses décisions. Ce qui
relève du produit (autres jeux, comptes, hébergement) s'y discute avant d'être
codé ici.

La **documentation technique** est dans **`docs/`** : `docs/README.md` dit
par où commencer (architecture, environnements, données, API, règles métier,
sécurité, web, back-office dans `docs/backoffice/`, mobile, vitrine, tests,
exploitation, recettes pour faire évoluer le code). Elle est relevée dans le
code de la 2.9.0 : quand elle diverge du code, le code fait foi, et le document
se corrige dans la même modification. `npm run docs:check` échoue si un
document cite un fichier qui n'existe pas.

Kibôtos sera **publié au grand public**, avec un jour des abonnements payants
(décision du 20 décembre 2026). Tout ce qui est **juridique** (droits des
visuels, RGPD, Google Play, paiements, licences) vit dans
**`docs/juridique.md`** : un sujet par titre, numéroté ; un sujet résolu a
son titre **barré** et une ligne qui dit comment, mais **n'est jamais
effacé**. Toute fonction qui touche à ces sujets y est reportée.

- **Comptes, rôles et administration depuis le 17 décembre 2026** (section 18).
  L'architecte a levé l'ancienne règle « pas d'authentification, pas de
  multi-utilisateur ». Celle-ci demeure : **pas de complexité inutile**.
- L'interface s'appelle **Kibôtos**. Le dossier (`pokemon`), le paquet
  (`pokedex-collection`), le conteneur (`pokedex-mongo`) et la base (`pokedex`)
  portent encore l'ancien nom : lire la section 3 avant d'en renommer un.
- Les données vivent dans MongoDB en local ; les visuels du catalogue dans
  `public/images/`, ceux des séries privées dans `storage/`, servis à leur
  seul propriétaire.
- La langue de l'interface, des messages d'erreur, des commentaires de code et
  des commits est le **français**.

## 2. Règles absolues

1. **Ne jamais supprimer de données de collection** (`items`, `batches`,
   `favorites`, `userSeries`, `movements`, `inventories`, `wallets`, `walletOps`) ni de compte sans accord explicite de l'utilisateur **dans le message
   courant**. MongoDB est en mode *standalone* : pas d'oplog, aucune
   récupération possible. Une suppression est définitive.
2. **Sauvegarder avant toute opération qui écrit** : `npm run backup`.
3. **Tester sur la base de test**, jamais sur la base réelle :
   `KIBOTOS_ENV=test npm start` (port 4100, base `pokedex_test`), ou `npm run
   dev` pour écrire du code (`docs/environnements.md`). **Ne jamais lancer ni
   importer `server/src/index.js` sans nommer l'environnement** : sans lui,
   c'est `local`, la vraie collection. Les tests automatiques ont leurs propres
   bases, `kibotos_autotest_<pid du lanceur>`, vidées par chaque fichier de
   test ; l'exécution suivante supprime celles des exécutions terminées.
4. **Aucun lien externe dans le projet** : pas de CDN, pas de police distante,
   pas d'image hébergée ailleurs. Les dépendances passent par npm, les polices
   par npm, les visuels sont copiés dans `public/images/`.
5. **Messages de commit sans guillemets doubles** — apostrophes simples
   uniquement (`'Classeur' à deux pages`), car ils sont collés dans
   `git commit -m "…"`.
6. **Commits et push : l'architecte seulement.** Pour des raisons de
   responsabilité, chaque commit et chaque push lui appartiennent. Claude
   prépare les fichiers et **propose** le message ; il ne lance `git commit`
   ou `git push` que sur **demande explicite de l'architecte dans le message
   courant**, et toujours à son nom (son identité git, sa clé SSH), sans
   aucune ligne `Co-Authored-By`.
   Le dépôt est **`CephaloSophie/kibotos`** (privé) : Kibôtos appartient
   entièrement à Cephalo Sophie.
7. **Le serveur en ligne est partagé** avec d'autres applications (kydos,
   mantis, board…) : n'y toucher qu'à `/opt/kibotos`, au processus PM2
   `kibotos`, à son site Nginx, à sa base et à son utilisateur MongoDB
   `kibotos`. Jamais `pm2 restart all`, `pm2 update`, `docker compose`, ni la
   configuration de MongoDB ou de Nginx des autres. La règle 1 vaut aussi pour
   la base du serveur, qui ne se reconstruit pas depuis la locale (section 20).

## 3. Lancer et vérifier

| Commande | Effet |
|---|---|
| `npm start` | MongoDB si besoin, build du front, serveur sur <http://127.0.0.1:4000> |
| `npm run dev` | L'environnement `dev` (4200, sa propre base), en rechargement à chaud (Vite : 5173) |
| `npm run env` · `env:clone -- --to dev` | L'environnement courant et l'origine de chaque réglage · copie la base locale vers une base de travail |
| **`npm run check`** | **Tout ce qui doit être vrai avant de proposer du code** : tests, compilations, règles de code, architecture, contrastes, documentation, licences, version (moins d'une minute, rien d'écrit dans le projet) |
| `npm run e2e` | Les parcours dans un vrai Chrome (web, back-office, **sept thèmes mobiles**), si un écran a changé |
| `npm run licences` | Après une dépendance ou une police ajoutée ou mise à jour : réécrit `/licences` et la liste du mobile |
| `npm run deps:check` | Une dépendance des cinq applications a-t-elle une faille connue ? |
| `npm test` · `lint` · `architecture` · `docs:check` | Une étape seule : tests du serveur, règles de code, frontières entre couches, fichiers cités par la documentation |
| `npm run backoffice` · `backoffice:init` · `backoffice:install` · `backoffice:test` · `backoffice:admin` · `backoffice:backup` | Le back-office sur <http://127.0.0.1:4050> (section 22) |
| `npm run setup:admin -- --username <id>` | Crée le premier compte de Kibôtos et lui rattache les données sans propriétaire ; mot de passe par `KIBOTOS_ADMIN_PASSWORD='…'` ou saisi masqué |
| `npm run data:check` | La base se contredit-elle ? La relit en entier, n'écrit rien (`docs/donnees.md`) |
| `npm run backup` | Une sauvegarde par compte : `backups/collection-<id>-<horodatage>.json` |
| `npm run backup:full` · `backup:daily` | Toute la base, en EJSON compressé, dans `backups/raw/` · la même dans la rotation du jour (`backups/quotidiennes/`) |
| `npm run backup:fetch` · `backup:verify -- <fichier>` | Rapporte ici les copies quotidiennes du serveur, et vérifie la dernière · recharge une copie dans une base d'essai, effacée après |
| `npm run restore:full -- <fichier> --vers <base neuve>` | Recharge une copie complète dans une base **neuve**, jamais par-dessus une autre |
| `npm run backups` | Liste les sauvegardes de la base courante |
| `npm run restore -- <fichier> --user <id> [--replace]` | Recharge une sauvegarde sur un compte |
| `npm --prefix client run build` | Build du front seul (application et vitrine) |
| `npm run pm2:start` | **tout le projet** sous PM2 (`ecosystem.config.cjs`), bases réelles : Kibôtos 4000, back-office 4050 |
| `npm run pm2:test` | Les deux sur les bases de test, 4100 et 4150 |
| `npm run pm2:restart` · `pm2:status` · `pm2:logs` · `pm2:stop` · `pm2:save` | Relance, état, journaux (`logs/`), arrêt, mémorisation |
| `npm run mobile:install` | Une fois : Capacitor, dans `mobile/app/` |
| `JAVA_HOME=/opt/android-studio/jbr npm run mobile:android` | `cap sync` puis l'APK de débogage (Java 21 exigé ; le système n'a que Java 17) |
| `npm run mobile:assemble` | Après une modification de `mobile/app/src/` : réécrit les scripts de `mobile/app/www/` (`-- --suivre` : en continu) |
| `npm run mobile:serveur -- <adresse>` | le serveur que l'APK joint d'elle-même (sans argument : l'affiche) |
| `npm run version:set -- 2.1.0` · `version:check` | écrit la version partout · dit où elle diverge (section 20) |
| `npm run deploy -- --avec-backoffice` ou `--sans-backoffice` (`-- --essai`) | met en ligne `origin/main` sur kibotos.cephalosophie.com (`deploy/README.md`) |

Trois adresses, une seule connexion : la **vitrine** sur `/` pour un
visiteur sans session (et toujours sur `/decouvrir`, section 21),
l'application sur `/` une fois connecté, l'application
mobile sur `/mobile/`. Le back-office a la sienne (4050) et ses propres comptes.

PM2 lance `scripts/launch.mjs`, comme `npm start`, et ne donne à chaque
processus que le nom de son environnement.

### Cinq environnements

`local` (votre collection, 4000), `dev` (4200), `test` (4100), `recette`
(4400) et `prod` (4300, en ligne) : ports, bases et dossiers de chacun sont
dans `config/environments/<nom>.env`, versionné et sans secret. `KIBOTOS_ENV`
choisit. Une variable déjà définie l'emporte sur le profil, le profil sur le
`.env` de la machine. Un environnement de travail refuse de démarrer sur une
base qui n'est pas la sienne. Détail : **`docs/environnements.md`**.

**Sauvegardes et base de test** : la vraie base (`pokedex`) sauvegarde dans
`backups/`, toute autre base dans `backups/<base>/`. La base de test a elle
aussi un compte `ameur` : sans ce rangement, ses sauvegardes auraient pris la
place de celles de la vraie dans la rotation des 40.

Mongo écoute sur le **port 27019** (27017 est déjà pris sur cette machine).
Les conteneurs publient en `network_mode: host`.

Le conteneur peut ouvrir **64 000 fichiers** (`ulimits` dans
`docker-compose.yml`, la valeur que recommande MongoDB). À 1 024, celle de
Docker, MongoDB s'est arrêté net deux fois en pleine suite de tests
(« too many open files », 18 décembre 2026) : chaque base ouvre environ
170 fichiers, et il ne les referme qu'une minute après sa suppression. D'où
aussi trois bases seulement par exécution de `npm test`, vidées plutôt que
recréées (`server/test/helpers.js`).

**Ne pas renommer le dossier `pokemon` sans précaution.** Docker Compose
prend le nom du dossier comme nom de projet : la vraie base vit dans le volume
`pokemon_pokedex-mongo-data`. Dossier renommé en `kibotos`, `docker compose`
ouvrirait un volume `kibotos_pokedex-mongo-data` **vide** et buterait sur le
conteneur `pokedex-mongo`, déjà pris. Avant tout renommage : `npm run backup`,
puis fixer `name: pokemon_pokedex-mongo-data` sur le volume dans
`docker-compose.yml`.

## 4. Architecture

Une dépendance ne va que dans un sens, et `npm run architecture` le vérifie.
Raisons et règles : `docs/architecture.md`.

```
config/environments/  les cinq environnements
server/src/           le serveur de Kibôtos (docs/serveur.md)
  index.js            démarrage ; bootstrap/ : base, sauvegarde, migrations, écoute
  app/                app.js (site et API des joueurs) · serviceApp.js (canal du back-office)
  core/               le socle, sans métier : config, base, HTTP, cache
  modules/<module>/   <module>.routes.js → services/ (un cas d'usage par fichier)
                      → domain/ (règles pures)
                      auth, users, categories, series, cards, collection, binders, board,
                      favorites, inventory, movements, tradebook, economy, media, backup,
                      review, audit, integrity, backoffice
server/test/          ses tests, sur des bases jetables
client/               l'application web et la vitrine (docs/web.md, docs/vitrine.md)
  src/app/            démarrage, routes, navigation
  src/features/<fonction>/   pages, components, domain, hooks, <x>Api, <x>Queries, <x>Mutations
  src/shared/         briques sans métier : ui, charts, api, format, hooks, query
  src/templates/      modèles d'affichage (section 17) : studio, atelier
  src/vitrine/        la vitrine (section 21)
  test/               tests des règles du web et de la vitrine
backoffice/           le back-office (section 22) : server/ (TypeScript), front/ (Angular)
mobile/               Kibôtos sur téléphone (mobile/README.md, docs/mobile.md)
  app/                l'application mobile (section 19) : src/ (les sources), www/ (ce qui est servi), android/ (Capacitor,
                      KbCameraPlugin.java : la caméra native et ML Kit du lecteur de cartes,
                      KbPosePlugin.java : coucher ou redresser l'écran)
  LECTEUR.md          le lecteur de cartes par caméra (section 19)
  designs/            les sept maquettes d'origine : electrique, plante, mer, sable, feu, craft, arcade
e2e/                  les parcours dans un vrai navigateur
scripts/              lanceurs, contrôles, sauvegardes, version, mise en ligne ; lib/ : ce qu'ils partagent
.github/workflows/    l'intégration continue : `npm run check` et `npm run e2e`
deploy/               la mise en ligne : PM2 du serveur, site Nginx, README.md
docs/                 documentation technique (README.md : par où commencer), et les études :
                      identification-des-cartes.md (caméra, OCR téléphone ou serveur),
                      juridique.md (ce qu'il faut assurer avant de publier)
```

Front : React 18 + Vite 6 + Tailwind v4 + React Router 7 + TanStack Query.
Serveur : Express 4 + driver MongoDB 7.

### Collections Mongo

**Règle d'or : toute donnée d'un collectionneur porte `userId`, et chacun de
ses index commence par `userId`.** Une requête ne parcourt que les lignes de
celui qui la fait, quel que soit le nombre de comptes : `query-plans.test.js` le
prouve page par page. **MongoDB refuse lui-même** une donnée à personne ou une
quantité sans ses exemplaires (`core/database/schemas.js`).

| Collection | Contenu |
|---|---|
| `users` | comptes : identifiant, nom affiché, rôle, statut, `categoryIds` (collections choisies), `activeCategoryId`, `maxBinders` (limite de classeurs propre au compte, `null` = défaut) |
| `sessions` | empreinte SHA-256 du jeton (jamais le jeton), expiration TTL, client (`web` ou `mobile`), navigateur |
| `categories` | Pokémon, One Piece… : nom, `slug`, `publisher` (éditeur), icône, couleur, ordre, statut |
| `series` | une série : `categoryId`, `ownerId` (`null` = catalogue partagé, sinon série **privée** de ce compte), `status` (`draft`, `pending`, `published`, `rejected`), `booster` (section 18), `goals` (objectifs, section 6), `review`, `rejection`, signatures `createdBy`, `updatedBy`, `publishedBy` |
| `userSeries` | ce qu'un compte fait d'une série : `tracked`, `alias` (surnom), `runs`, `runLabels`, `binder` et `binders` (le vrai classeur, un par fois : section 9), `theme`, `covers` (couverture de chaque classeur, section 7), `accueil` (classeur de l'accueil du mobile), `goal` (objectif poursuivi), `starred` (classeurs favoris), `stats` |
| `cards` | le catalogue, une ligne par carte, avec `categoryId`, `ownerId`, `published` |
| `items` | **ce qu'un compte possède** : `quantity`, `copies[]` (une entrée datée par exemplaire), `tags`, `favoriteIds`, et un instantané `card` pour que les tris globaux soient servis par un index |
| `batches` | lots d'ajout, annulables |
| `favorites` | listes de favoris, 100 par compte au plus |
| `movements` | échanges, dons, ventes, pertes, avec un instantané des cartes concernées ; **annulables** |
| `inventories` | pointages physiques : ce que l'application croyait détenir, ce qui a été compté, ce qui a été décidé |
| `reviews` | envois en validation : cible, auteur, validateur assigné, décision, historique |
| `wallets` · `walletOps` | diamants, VIP, scans et classeurs obtenus, un document par compte ; le grand livre, `opId` unique par compte |
| `scanDays` · `economyDays` | scans d'un compte pour un jour (90 jours) ; totaux du jour |
| `auditLogs` | journal du catalogue et des joueurs : auteur signé, action, cible, changements avant → après |
| `migrations` | les migrations de données déjà passées (`_id` = leur nom), pour qu'aucune ne repasse sur un réglage fait depuis |
| `settings` | réglages généraux, un document par sujet : `economie` → la dernière publication du back-office ; `comptes` → `maxBinders`, l'ancien défaut, tant que rien n'est publié |

## 5. Vocabulaire des compteurs — à respecter partout

Défini par l'utilisateur, non négociable :

| Mesure | Ce qu'elle compte |
|---|---|
| `ownedQty` — exemplaires au total | tout ce qui est détenu, doublons compris |
| `ownedDistinct` — cartes différentes | une carte compte une fois (c'est la progression) |
| `singles` — en un seul exemplaire | cartes sans doublon |
| `duplicatedCards` — cartes en double ou plus | cartes détenues **plus d'une fois** |
| `duplicatedCopies` — exemplaires en double | **leurs exemplaires, tous comptés** |
| `missing` | catalogue − cartes différentes |

Deux égalités vraies partout :

```
ownedQty      = singles + duplicatedCopies
ownedDistinct = singles + duplicatedCards
```

Exemple donné par l'utilisateur : 5 exemplaires de X1, 8 de X5, 3 de X7, 9 de
X11 → **25** exemplaires en double (5 + 8 + 3 + 9), sur 4 cartes. Une carte
détenue 2 fois compte **2**, pas 1 : on compte les exemplaires possédés, pas
les exemplaires supplémentaires.

## 6. Niveaux : faire une série plusieurs fois

Modèle central, à comprendre avant de toucher aux séries.

- Une série peut être faite **plusieurs fois** (`userSeries.runs`, 1 à 20 — un réglage propre à chaque compte).
- Le **niveau N** d'une série = les cartes détenues **au moins N fois**.
- **La priorité est automatique** : le 1ᵉʳ exemplaire d'une carte garnit la
  série n° 1, le 2ᵉ la n° 2, etc. Rien n'est affecté ni stocké par exemplaire.
- Conséquence voulue : **les saisies antérieures alimentent les niveaux sans
  aucune migration**, puisque tout se déduit de `quantity`.
- Côté serveur : `buildLevels()` dans `series/domain/levels.js`, à partir d'un histogramme des
  quantités ; `levelFields(level)` dans
  `collection/domain/ownershipQuery.js` calcule
  `levelQty = max(0, quantity − (N − 1))`.
- Invariant vérifié par les tests : **somme des `levels[].owned` = `ownedQty`**.

### Objectifs : set principal, master set, master ultra set

Demandé par l'architecte le 30 décembre 2026 (2.7.0). Une série se finit de
trois façons ; le back-office dit **quelles cartes et quels tirages** chacune
demande (`series.goals`), chaque collectionneur choisit la sienne
(`userSeries.goal`), ou aucune.

- `cards` : `*` ou des **positions** (`1-103, 141`). `versions` : `null` (une
  carte compte une fois), une liste, ou `*` (chaque tirage demandé que la
  carte a compte un point).
- **Un objectif ne change aucun compteur** de la section 5 : son avancement
  vit à côté, dans `userSeries.stats.goals`.
- **Tirage d'un exemplaire** : `items.copies[].version`. Non précisé = le
  premier tirage de la carte : rien à migrer, rien à ressaisir. Les tirages ne
  se comptent qu'au niveau 1.
- Le classeur d'un objectif ne contient que ses cartes, dans l'ordre. **Une
  pochette = une carte** : une reverse manquante se marque sur la pochette
  garnie, elle n'en occupe pas une seconde.
- **Règne Delta** : 103 · 228 (141 cartes + 87 reverses) · 234.
  **30ᵉ Anniversaire** : 128 · 158 · 191. **Aucune définition officielle
  n'existe** : ces réglages se corrigent dans le back-office ; sources et
  réserves dans `docs/regles-metier.md`.
- Mobile : le noyau fait le calcul et ouvre la feuille ; **chaque thème dessine
  son commutateur**. Une page de classeur ne se déduit plus de l'index :
  `KB.objectifs.cartes()` et `KB.objectifs.page()`.

## 7. Nommage des séries

- Le **nom officiel** (`series.name`) vient de l'import. Il est **toujours
  affiché** et **non modifiable** par le collectionneur — sauf sur sa série
  privée (`ownerId` = lui). Au catalogue, seul le back-office le corrige.
- Le **surnom** (`userSeries.alias`) est libre et s'affiche sous le nom officiel.
- Chaque **niveau** peut avoir son nom (`userSeries.runLabels[n]`), affiché sur sa
  pastille et dans « Mes séries » déplié.
- Les noms n'entrent dans aucun calcul.

### Couvertures des classeurs

Une série faite N fois, c'est **N classeurs** (section 6) : le 1ᵉʳ exemplaire
d'une carte garnit le classeur 1, le 2ᵉ le classeur 2. Une carte n'est jamais
dans deux classeurs à la fois, et rien ne s'affecte à la main.

Chaque classeur a sa **couverture**, choisie par le collectionneur :

| Réglage | Où il vit | Valeurs |
|---|---|---|
| couleur ou matière | classeur 1 : `userSeries.theme` ; les autres : `userSeries.covers[n].theme` | les 24 clés de `client/src/features/binders/domain/binderThemes.js`, ou la **couleur exacte** du vrai classeur (`#c0392b`, 2.9.0 : `freeCover.js` en tire un texte lisible) |
| titre | `covers[n].title` | libre, 40 caractères ; par défaut le nom du niveau (`runLabels[n]`), sinon celui de la série |
| informations affichées | `covers[n].show` | `serie`, `code`, `pourcentage`, `cartes`, `fois`, `valeur` |
| mise en page | `covers[n].layout` | `classique`, `bandeau`, `tranche`, `centre` |

- **24 couvertures** : seize couleurs (classique, écarlate, océan, forêt,
  soleil, améthyste, corail, glace, nuit, rose, ardoise, cuivre, bordeaux,
  lagon, menthe, lavande) et huit **matières** (or, argent, cuir, kraft,
  carbone, holographique, denim, marbre). Une matière n'est qu'un dégradé de
  plus, posé sur la couleur : aucune image.
- Le serveur ne connaît que les **clés** (`BINDER_THEMES`, `COVER_LAYOUTS`,
  `COVER_FIELDS` dans `binders/domain/covers.js`) et refuse toute autre valeur (`parseCovers`).
  Le mobile importe la liste du web : `npm run mobile:assemble` après toute
  modification de `binderThemes.js`. `binder-themes.test.js` échoue si les
  listes du serveur et du web divergent.
- `null` = couleur **automatique**, stable et propre à chaque série (déduite
  de son identifiant), rien n'est stocké. Elle est tirée des **douze couleurs
  d'origine** : aucune série d'avant les 24 couvertures n'a changé de couleur.
  Un classeur n ≥ 2 sans choix prend la couleur de la série décalée de
  (n − 1) × 5 crans, pour distinguer les classeurs d'un coup d'œil.
- La couleur du classeur 1 se choisit à la création d'une série personnelle ;
  toutes les couvertures dans les réglages de la série (onglets « Classeur
  n »), et sur mobile dans les Réglages.
- **Étagère de « Mes séries »** : repliée, un classeur par série, marqué ×N ;
  dépliée (« Un classeur par fois »), un classeur par niveau, chacun à sa
  couverture, qui ouvre le classeur à ce niveau (`?vue=classeur&level=n`).
- **Tous les classeurs d'un coup** (2.9.0) : la vue « Ensemble », groupée par
  l'endroit où ils sont rangés (`binder.place`) ; `PATCH /api/series/binders`
  donne à plusieurs le même emplacement ou le même format, jamais l'ordre des
  pochettes. Mesuré avec 501 classeurs et 20 000 cartes : 0,4 s.
- **Classeurs favoris** (2.7.0) : un cœur par classeur
  (`userSeries.starred` = les niveaux), sur le web et le mobile ; à ne pas
  confondre avec l'étoile du classeur de l'accueil (section 18).
- Chaque couverture est **mesurée** par `server/test/binder-themes.test.js` :
  nom ≥ 4,5:1 (aussi sous la fenêtre d'étiquette) et accent ≥ 3:1, sur les
  deux extrémités du dégradé, grain et matière compris. Une couverture
  ajoutée passe la même mesure, ou le test échoue.

## 8. Tableaux de bord

Un seul calcul (`GET /api/board`), toujours limité au compte et à sa
collection active, sert trois écrans : la collection entière,
une série, une liste de favoris. Le périmètre vient de `seriesId`, `favorite`
ou `tag`. Côté client, c'est le même composant `<Board>` dans les trois cas —
mêmes mesures, mêmes mots, mêmes graphiques.

Chaque tableau de bord montre : cartes différentes, exemplaires, cartes en
double, **exemplaires en trop**, manquantes, valeurs, les pièces maîtresses (la
plus chère, la plus répétée, la plus rare, la dernière arrivée, la plus chère
qui manque), la répartition par nombre d'exemplaires et par rareté, les
acquisitions dans le temps, les listes de favoris et les étiquettes.

**Attention au vocabulaire** : deux mesures de doublons cohabitent, et c'est
voulu.

| Mesure | Une carte détenue 3 fois compte… |
|---|---|
| `duplicatedCopies` — exemplaires en double (section 5) | **3** |
| `extraCopies` — exemplaires en trop, au-delà du premier | **2** |

La seconde est celle qu'on affiche quand on parle de ce dont on peut se
séparer. Elle vaut toujours `ownedQty − ownedDistinct`.

### Graphiques

Pas de librairie : du SVG écrit à la main dans `client/src/shared/charts/`.

- **Une seule teinte par graphique.** Toutes les mesures sont des grandeurs,
  jamais des identités : la couleur dit « plus » ou « moins », pas « qui ».
- L'échelle `--viz-1` → `--viz-5` est définie par chaque modèle d'affichage
  (`templates/<modèle>/tokens.css`), pour chaque thème — un seul bleu dans
  Studio. Sur fond sombre « plus » = plus clair ; sur fond clair « plus » = plus
  d'encre. Elle n'est utilisée (`shade="scale"`) **que** si l'ordre des lignes
  est lui-même une grandeur (détenues 2 fois, 3 fois…).
- **Chaque barre porte sa valeur écrite** : les premiers pas de l'échelle
  passent sous 3:1 de contraste en thème clair, rien ne doit se lire à la
  couleur seule.

## 9. Classeur

`GET /api/series/:id/binder` rend une série comme un classeur réel.

### Le classeur, identique au vrai

Demandé par l'architecte le 31 décembre 2026 (2.9.0). Un collectionneur règle
le classeur de Kibôtos comme celui de son étagère (`userSeries.binder`,
`physicalBinder.js`) : pochettes jusqu'à 6 × 6, feuilles, couleur des pages,
anneaux ou couture, sens du rangement, une ou deux faces, tirages à part,
emplacement, et ce qu'il a rangé à la main.

- **`planPockets()` (`binders/domain/pocketPlan.js`) est le seul endroit qui dit
  quelle carte est dans quelle pochette** ; web, téléphone et carnet en partent.
  Pochettes laissées vides, page neuve, cartes déplacées ; second **tome**
  quand les feuilles sont pleines.
- **Un réglage par classeur** : le n ≥ 2 suit le premier tant qu'on n'y touche
  pas (`binders[n]`), sauf l'emplacement. **Un rangement par objectif**.
- **Ranger ne touche à aucune carte ni à aucun compteur** (section 5).
- `POST /api/series/:id/binder/arrange` ; la sauvegarde de la collection le porte.
- Limite connue : avec les reverses à part, le classeur 2 compte encore une
  carte détenue deux fois, même si ses deux exemplaires sont deux tirages
  rangés dans le classeur 1.

### Le feuilleter

- `rows` × `cols` : format des pochettes (3×3, 4×4, 3×5…), borné à 6×6.
- `spread` : 1 ou 2 pages affichées.
- **En double page** : la page 1 est **seule à droite**, le carton de
  couverture à sa gauche ; ensuite les pages se font face (2-3, 4-5…) ; si la
  dernière page tombe à gauche, le **dos du classeur** ferme la double page.
- `page` : page exacte. `find` : aller à la page contenant une carte (numéro ou
  nom). `seek=missing|owned` + `from` + `dir` : sauter à la prochaine page qui
  contient une carte manquante (ou possédée).
- L'ordre est celui des numéros, sauf ce qu'on a rangé à la main : un classeur
  ne se trie pas.
- Navigation : flèches au milieu de la reliure, flèches flottantes sur les
  côtés, flèches ← → du clavier, et plein écran (API du navigateur, repli
  maison si elle est refusée).
- **Tourner la page** : ce n'est pas le classeur qui bouge, c'est **une
  feuille, et elle a deux faces**. L'une se lève d'un côté de la reliure,
  l'autre retombe de l'autre ; dessous, la page suivante se découvre et
  l'ancienne se fait couvrir (`leafTurn()`, `binders/domain/leafTurn.js`, et
  `BinderSide.jsx`, qui garde la page quittée le temps du geste ; classes
  `tpl-leaf-*` de `templates/base.css` ; durée et courbe viennent du modèle).
  Le mouvement ne part que lorsque les nouvelles cartes sont là : jamais de page
  blanche. Aucun si le système demande moins de mouvement.
- **Les deux planches ont le même format.** La reliure est posée *entre* elles,
  jamais dans l'une des deux — sinon la page de droite perd la largeur de la
  reliure.
- **Plein écran** : il ne reste que le classeur. Réglages, repères et légende
  disparaissent ; la planche se cale sur la fenêtre grâce au rapport exact
  `colonnes × 63 / rangées × 88`, donc **rien à faire défiler**. Un bandeau
  rappelle la série et la page, et garde le saut à la prochaine manquante.
- **Téléphone couché** (2.9.0) : deux pages, comme sur ordinateur.
- **Téléphone et tablette en portrait** (< 1024 px) : **une seule page,
  toujours** — la double page n'y est même pas proposée ; la préférence
  enregistrée revient dès que l'écran s'élargit (`spread` effectif dans
  `Binder.jsx`). Une barre `‹ Page N sur M ›` aux cibles larges sous le
  classeur, et le **balayage du doigt** pour tourner (gestes franchement
  horizontaux seulement, sinon on bloquerait le défilement).
- **Tout le classeur à l'écran** (2.10.0) : la planche se cale sur la hauteur de
  la fenêtre, deux pages d'office sur ordinateur. Une seule ligne au-dessus :
  page, « Trouver une carte », prochaine manquante, « Mon classeur », « Ranger »,
  réglages, plein écran.
- **Réglages** : une feuille, sur ordinateur aussi. Sur petit écran, la ligne se
  réduit à la page, aux réglages et au plein écran. Les réglages, la carte des pages et le
  saut à la prochaine manquante vivent dans une **feuille** qui monte du bas,
  et qui se referme dès qu'on choisit une page.
- **Pages complètes** (`markComplete`, option à cocher) : une marque
  « Complète » et un liseré sur chaque page dont toutes les pochettes sont
  garnies, au niveau affiché. Avec un objectif, il faut aussi que plus aucun
  tirage demandé n'y manque.
- **Carte des pages** : `pageMap` (`{ page, owned, slots, status, incomplete? }`, statut
  `complete | partial | empty`) et `pageStats` (`complete`, `partial`,
  `empty`, dont la somme vaut `pages`) sont calculés par le serveur à chaque
  réponse. Une case par page, avec sa jauge ; un clic y mène.

### Pochettes vides : opaque ou transparent

`transparent` (dans `userSeries.binder`, ou `?transparent=1`) change ce qu'on voit
dans une pochette vide.

- **Opaque** — la carte manquante apparaît en noir, à sa place.
- **Transparent** — on voit au travers, comme dans un vrai classeur.

  **Une pochette a deux faces.** La page 1 et la page 2 sont les deux côtés de
  la même feuille : en 3 × 3, la pochette 1 de la page 1 **est** la pochette 3
  de la page 2 — mêmes rangées, colonnes inversées, puisqu'on la regarde par
  l'autre côté. Deux cartes y tiennent, dos à dos.

  D'où le **sens du regard**, donné par la parité de la page :

  | Page | On regarde vers |
  |---|---|
  | **impaire** (celle de droite, non retournée) | les pages suivantes : P+1, P+2… |
  | **paire** (celle de gauche, déjà retournée) | les précédentes : P−1, P−2… |

  À chaque feuille traversée, deux choses changent :

  1. **les colonnes s'inversent** une feuille sur deux (profondeur impaire) ;
  2. **la face change** — profondeur **impaire** : on regarde la pochette d'en
     face par l'arrière, donc c'est le **dos** de la carte ; profondeur
     **paire** : son **recto**.

  On s'arrête à la **première pochette garnie**. Si on sort du classeur sans
  rien trouver, la pochette **reste noire**.

  Exemples en 3 × 3, vérifiés par les tests :

  | Pochette vide | Ce qu'on voit |
  |---|---|
  | page 1, pochette 1 (carte 1) | le **dos** de la carte 12, qui occupe l'autre face — page 2, pochette 3 |
  | page 1, pochette 1, carte 12 absente aussi | le **recto** de la carte 19 (page 3, profondeur 2), **flou** : ce n'est pas la même feuille |
  | page 4, pochette 2 (carte 29) | le **dos** de la carte 20 (page 3, profondeur 1) |
  | page 4, pochette 3 (carte 30) | la carte 19 manque aussi → le **recto** de la carte 12 (page 2, profondeur 2) |
  | plus rien jusqu'au bord du classeur | **noir** |

  Côté serveur : `seeThroughPosition()` dans `binders/domain/binderLayout.js` renvoie
  `{ pos, depth, page }`. La réponse porte `slots[].ghosts[]`, aligné sur
  `slots[].cards[]`, chaque fantôme portant `depth` et
  `face: 'back' | 'front'`.

  Côté client, la profondeur se lit **trois fois** : l'image s'efface
  (`DEPTH_FADE`), se trouble (`DEPTH_BLUR`) et des points en haut à droite
  comptent les feuilles traversées.
  Le **dos** est dessiné en SVG (`components/CardBack.jsx`) — aucun visuel ne
  vient d'ailleurs. Une série peut fournir le sien en déposant
  `public/images/<set>/dos.webp` : le serveur l'expose en `series.backImage`.

- **Repères de place** (`showEmpty`, uniquement en transparent) — assombrit les
  pochettes vides et numérote leur place dans la page, pour retrouver la
  structure du classeur quand les cartes vues au travers la brouillent.

## 10. Valeur d'une carte

Le prix relevé à la source n'est **jamais** la valeur affichée. La règle, fixée
par l'utilisateur :

```
pc = p + (6 × p) / 10          (soit p + 60 %)
```

- `p` — prix source, stocké dans `basePriceEur` ;
- `pc` — valeur retenue, stockée dans `priceEur`.

**Tout** calcule sur `pc` : valeur d'une carte, d'une série, d'un niveau, d'un
lot, des doublons, de l'inventaire. `basePriceEur` n'est affiché que sur la
fiche d'une carte, à titre de référence.

Conséquences à respecter :

- `series/domain/importedDocuments.js` applique la formule à l'import (`basePriceEur` = brut) ;
- l'**export d'une série rend le prix source**, sinon un aller-retour
  multiplierait la valeur à chaque passage ;
- `migratePrices.js` convertit les données antérieures une seule fois ; il se
  reconnaît à l'absence de `basePriceEur` et ne peut pas s'appliquer deux fois ;
- une carte saisie à la main voit sa valeur majorée comme les autres.

## 11. Inventaire

L'espace inventaire sert à **confronter l'application aux vraies cartes**, pas à
afficher des chiffres de plus.

Deux mesures le structurent, pour une série faite `R` fois :

| Mesure | Définition |
|---|---|
| **en classeur** | `Σ min(quantité, R)` — ce qui garnit les pochettes |
| **supplémentaires** | `Σ max(0, quantité − R)` — les doubles hors classeur |

Elles s'additionnent toujours à `ownedQty`. Côté serveur, « en classeur » se
déduit des niveaux déjà stockés : `Σ levels[n].owned` pour `n ≤ R`.

- `GET /api/inventory/overview` — synthèse d'ensemble.
- `GET /api/inventory/series` — une ligne par série, filtrable sur
  *possédée / non*, *connue (importée) / personnelle*, *suivie / non*.
- `GET /api/inventory/cards` — portées `all`, `binder`, `extras`, `singles`,
  `duplicated`, filtrables par série, favori, étiquette, recherche.
- `GET /api/inventory/issues` — anomalies classées *erreur / attention / info* :
  cartes orphelines, quantité incohérente avec les exemplaires datés, valeurs
  désynchronisées, cartes sans prix, écarts de pointage non tranchés, pertes.
- **Pointage** (`/api/inventory/sessions`) : l'application fige ce qu'elle croit
  détenir, l'utilisateur compte, et la clôture se fait au choix — *aligner la
  collection* (les manques sortent comme **pertes**, traçables et annulables) ou
  *laisser les écarts ouverts*, auquel cas ils remontent dans les anomalies.

## 12. Mouvements de cartes

`/api/movements` — quatre opérations : `trade` (échange), `gift` (don), `sale`
(vente), `loss` (perte).

- L'échange est le seul à faire **entrer** une carte en retour.
- La vente porte un prix facultatif, **10 centimes par défaut**.
- Champs facultatifs : `person`, `place`, `note`. La date est automatique.
- Chaque opération est **confirmée** avant écriture et reste **annulable** :
  annuler remet exactement l'état d'avant.
- Les exemplaires retirés sont **les plus récents** : le premier exemplaire
  obtenu garnit le classeur, on cède les doubles. On peut dire **quel tirage**
  part et lequel arrive (`outVersion`, `inVersion`, 2.8.0).
- Le mouvement garde les exemplaires partis (`out.copies`, `out.lost`) :
  l'annulation les rend à leur date, avec leur note.

## 13. Format d'import de la collection

Un fichier de cartes possédées **doit** se déclarer :

```json
{ "format": "pokedex-collection/1", "cards": [{ "ref": "001/103", "quantity": 2 }] }
```

Sans cette clé, il est **refusé en entier, avant toute écriture**, avec le
détail des erreurs. C'est ce qui empêche un export de série d'écraser la
collection. Depuis la 2.9.0, chaque série y porte aussi son classeur (`settings`),
qu'une fusion ne pose que sur une série pas encore suivie. Règles : `quantity` entier 1–999, `acquiredAt` dates valides,
`tags` / `favorites` tableaux de chaînes, `ref` obligatoire (ou `number` +
`setNumber`).

## 14. Navigation

La navigation est rangée en **deux groupes**, les mêmes partout (`NAV_GROUPS`
dans `client/src/app/layout/navigation.js`).

| Groupe | Entrées |
|---|---|
| Ma collection | Tableau de bord, Mes séries, Mes cartes, Inventaire |
| Catalogue et outils | Catalogue des séries, Importer / sauvegarder, Fonctionnalités |

**Menus allégés (2.2.0, décision de l'architecte)** : ce qui n'est pas une
destination n'est pas une entrée de menu.

- **Doublons et Favoris** sont des **filtres** de « Mes cartes ».
- **Échanger, donner, vendre, déclarer perdue** : depuis la **fiche d'une
  carte** (« Céder cette carte »).
- **Historique** (lots d'ajout, échanges et sorties) : depuis « Mes cartes »
  et « Mon compte ».
- Le **carnet d'échange** (`/carnet`) s'ouvre aussi depuis « Mes cartes ».
- Les pages `/doublons`, `/favoris`, `/echanges`, `/historique` restent,
  rattachées à « Mes cartes » (`also` dans `NAV_GROUPS`, `RubriqueLink`) : elle
  reste allumée quand on y est. « Mes cartes » y mène par une rangée de liens.
- Même règle dans les sept thèmes mobiles (section 19).

La forme de la navigation dépend de l'appareil et du modèle d'affichage
(section 17) : **barre latérale** sur ordinateur, **rail** (icône et nom
court, tout à un geste) sur tablette, **onglets** en bas sur téléphone.

**Boutique** (`/boutique`) n'est pas au menu : le losange et le solde de
diamants, en pied de barre latérale, dans le rail et dans « Plus », y mènent.

Le **sélecteur de collection** (Pokémon, One Piece…, ou « Toutes mes
collections ») est en tête de la navigation, sous toutes ses formes ; le compte
et les diamants sont en pied de barre latérale et dans la
feuille « Plus ».

Sur téléphone : **quatre onglets** (Accueil, Mes séries, Mes cartes, Catalogue)
— deux de chaque côté du bouton d'ajout —, et tout le reste dans la feuille
« Plus », groupée, chaque entrée avec son nom complet et ce qu'elle fait.

### « Mes séries » et « Catalogue des séries » ne disent pas la même chose

| Page | Sujet | Ce qu'on y voit |
|---|---|---|
| **Mes séries** | *votre avancement* | par défaut une **étagère de classeurs**, chacun à sa couverture (section 7), repliée (un classeur par série, ×N) ou dépliée (un classeur par fois) ; en **liste**, une ligne par série suivie : progression, exemplaires, manquantes, doublons, valeur ; l'aperçu montre l'état de possession (les manquantes sont ternes) |
| **Catalogue des séries** | *les séries elles-mêmes* | toutes les séries existantes, avec un large ruban de **leurs** cartes en vraies couleurs, « Voir les N cartes » et « Classeur » ; ce que vous en possédez tient en une mention discrète |

## 15. Conventions de code

- Modules ES (`"type": "module"`), pas de TypeScript, sauf dans `backoffice/`.
- **Un fichier, un sujet**, du nom de ce qu'il exporte : un cas d'usage, un
  composant, une règle. ESLint plafonne la taille et la complexité : un fichier
  qui dépasse se découpe, on ne relève pas le plafond.
- **Une règle métier est une fonction pure** dans un dossier `domain/`, avec son
  test ; une route ne contient aucune logique.
- Avant de proposer du code : `npm run check`.
- Commentaires en français, et **seulement quand ils expliquent un pourquoi**
  qui ne se lit pas dans le code (une règle métier, un choix d'index, un piège).
- Les filtres, tris et pages vivent dans l'URL (`useQueryState`) : un affichage
  se partage et survit au rafraîchissement.
- Les écritures passent par `useWrite()`, qui réinvalide les vues
  dérivées (compteurs, stats, classeur).
- Toute écriture sur les séries recalcule les compteurs
  (`refreshSeriesStats`) ; `POST /api/stats/recompute` remet tout à plat.
- Priorité au rendu **web**, mais chaque écran doit rester utilisable sur
  téléphone (grilles qui s'adaptent, rubans défilants, en-têtes compacts).
- **Fenêtre d'ajout** : la dernière carte saisie — nouvelle ou incrémentée —
  remonte **en tête** du lot. Sur téléphone, `Modal phone="full"` lui donne
  tout l'écran, le champ reste collé en haut et série / date se replient.
  La remise à zéro ne se fait **qu'à l'ouverture** : la relancer quand la
  série par défaut change effaçait la première carte saisie.
- **Booster** : le lot s'arrête au booster de chaque série (section 18) ; la
  fenêtre le lit par `useBoosters()`, et le serveur le vérifie de toute façon
  (`collection/services/checkBoosters.js`).

## 17. Modèles d'affichage

Tout ce qui se **voit** — couleurs, polices, rayons, ombres, mouvement — et la
**disposition** selon l'appareil vit dans `client/src/templates/`, séparé des
écrans. Son `README.md` explique comment éditer un modèle ou en dupliquer un.

| Fichier | Rôle |
|---|---|
| `<modèle>/tokens.css` | **à quoi ça ressemble** : variables des thèmes clair et sombre, densités |
| `<modèle>/config.js` | **comment c'est disposé**, par appareil : `nav`, `modal`, `binderMaxSpread`, `density`, et le style de `motion` |
| `base.css` | **comment ça marche** : coquille, fenêtres, feuille de classeur, cibles tactiles — aucune couleur, durée ou rayon en dur |
| `TemplateProvider.jsx` | détecte l'appareil, pose `data-template`, `data-device`, `data-nav`… sur `<html>`, expose `useTemplate()` et `usePresence()` |
| `check-contrast.mjs` | `node client/src/templates/check-contrast.mjs <modèle>` — échoue si un couple passe sous son seuil |

- Deux modèles : **Studio** (par défaut — ardoise, or réservé à l'action,
  données en bleu) et **Atelier** (papier chaud, sarcelle, angles nets),
  dupliqué de Studio pour prouver la procédure. Le choix se fait dans
  **Apparence** (icône palette : barre latérale, rail, feuille « Plus ») et
  reste dans `localStorage.template`.
- **Appareils** : `phone` (< 640 px), `phoneLandscape` (couché, < 500 px de
  haut), `tablet` (portrait < 1024 px), `tabletLandscape` (paysage < 1024 px,
  ou tactile < 1280 px), `desktop`. Les seuils 640 / 1024 sont ceux de `sm:`
  et `lg:` : le profil et les classes Tailwind basculent au même pixel.
- Les écrans lisent la **disposition** par `useTemplate().profile` : `Layout`
  (`nav`), `Modal` (`modal`, sauf `phone="full"` qui force le plein écran sur
  téléphone), `Binder` (`binderMaxSpread`). Jamais de couleur en dur dans un
  écran : `var(--surface-*)`, `var(--text-*)`, `var(--line*)`, `var(--accent)`,
  `var(--tpl-selected-*)`, `var(--tpl-primary-*)`.
- Contraste exigé, mesuré pour chaque modèle et chaque thème : texte ≥ 4,5:1,
  bords de contrôle et indicateurs d'état ≥ 3:1, chaque pas de `--viz-*` ≥ 3:1.
- Les fenêtres jouent une **animation de sortie** (`usePresence`) : pendant
  ce temps, `Modal` affiche le contenu qu'elle avait ouverte.

## 18. Comptes, catégories et rôles

Demandé par l'architecte le 17 décembre 2026. Tout est couvert par `npm test`.
**Depuis la 2.5.0, « l'administration » dont parle cette section est le
back-office** (section 22) : ses règles n'ont pas changé, son adresse, ses
comptes et sa base si.

### Comptes et sessions

- Un compte = un collectionneur. Mots de passe hachés par **scrypt** ; une
  connexion manquée prend le même temps que le compte existe ou non.
- Session : un jeton opaque, dont seule l'**empreinte** est stockée, à durée
  glissante (`KIBOTOS_SESSION_DAYS`, 30 j). Sur le web, cookie
  `kibotos_session` HttpOnly SameSite=Lax ; pour la future application mobile,
  `Authorization: Bearer` (connexion avec `client: 'mobile'`).
- Inscription libre par défaut ; `KIBOTOS_SIGNUP=closed` la réserve au
  back-office. **Elle reste ouverte en ligne** (décision de l'architecte,
  19 décembre 2026) : ce qu'un compte occupe est borné par sa **limite de
  classeurs** (plus bas). Le premier compte se crée par `npm run setup:admin`, le premier
  membre de l'équipe par `npm run backoffice:admin`.
- Changer de mot de passe ferme les autres sessions ; un compte désactivé est
  déconnecté sur-le-champ.
- **Supprimer son compte** (2.8.0, `eraseAccount.js`) : par son propriétaire
  seul, mot de passe et identifiant retapés ; tout part aussitôt, le compte en
  dernier. Une collection Mongo nouvelle qui porte `userId` s'ajoute à `OWNED`,
  ou `delete-account.test.js` échoue.
- **Espace** : les visuels d'un compte sont plafonnés
  (`KIBOTOS_MAX_STORAGE_MB`, 300 par défaut).

### Middlewares (`auth/middlewares/`, `server/src/core/http/`)

Dans l'ordre : en-têtes de sécurité (CSP `'self'`) → `authenticate` (cookie ou
jeton, sans rien exiger) → `csrfGuard` (une écriture par cookie doit venir du
même site) → corps JSON (2 Mo, 400 Mo pour les imports) → `scope`
(`req.scope = { userId, categoryId }`, catégorie lue dans l'en-tête
`X-Kibotos-Category`) → `requireAuth` → `requirePermission('…')` sur chaque
route qui le demande. Limiteur sur la connexion et l'inscription.

### Catégories

Le niveau au-dessus des séries : Pokémon, One Piece, Dragon Ball, football…
Chaque série appartient à une catégorie. Chaque collectionneur choisit les
siennes (`users.categoryIds`), en ajoute à tout moment depuis « Mon compte »,
et passe de l'une à l'autre par le sélecteur ; « Toutes mes collections » les
réunit. Seul le super administrateur les crée et les publie ; les autres rôles
d'administration en **proposent**, qu'un super administrateur valide.

Chaque catégorie a son **éditeur** (`publisher`, 60 caractères) : The Pokémon
Company, Konami, Panini, Topps… Saisi dans l'administration, journalisé,
affiché au choix des collections (web et Réglages du mobile). La migration
**`categories-2.2.0`** (`migrateCategories.js`, au démarrage, une fois) donne
son éditeur à Pokémon et crée **Yu-Gi-Oh!** (Konami), **Panini** et **Topps**,
publiées, sans séries : une catégorie supprimée ensuite ne revient pas.

**Données de test (21 décembre 2026)** : huit catégories en local et en
ligne. Dragon Ball et One Piece (Bandai), Magic: The Gathering (Wizards of
the Coast) et Disney Lorcana (Ravensburger) ont été créées par l'API, pas
par une migration. Chaque jeu a ses deux séries les plus récentes, avec
leurs visuels ; Yu-Gi-Oh! a reçu les siennes, et Panini et Topps restent
vides. Le compte `ameur` a neuf classeurs simulés de plus, et sa limite de
classeurs est passée à 15. Noms de séries et raretés sont ceux de la source,
sans traduction (décision de l'architecte : les cartes s'affichent à
l'identique). Sources, profils et moyen d'annuler :
`backups/simulation-categories/README.md` (local seulement). Ce que chaque
source interdit : `docs/juridique.md`.

### Classeur de l'accueil

`userSeries.accueil` = le niveau (1 à 20) du classeur sur lequel le mobile
s'ouvre, ou `null`. **Un seul par compte et par collection** : le poser sur
une série le retire des autres de la même catégorie (`PATCH /series/:id
{ accueil }`). Refusé (400) sur une série non suivie ; retiré quand la série
cesse d'être suivie. Le mobile l'applique à chaque lancement (une fois par
session, `sessionStorage kb.lance.*`) ; le web le règle dans les réglages de
la série. `categories-accueil.test.js`.

### Rôles

| Rôle | Nom à l'écran | Ce qu'il ajoute |
|---|---|---|
| `user` | Collectionneur | sa collection, ses séries privées, ses classeurs |
| `editor` | Contributeur | le back-office : préparer des séries (saisie ou JSON), proposer une catégorie, les envoyer en validation |
| `admin` | Administrateur | valider les séries des contributeurs, modifier tout brouillon, lire tout le journal |
| `superadmin` | Super administrateur | catégories, prix des cartes, publication directe, modification d'une série publiée, comptes |

Chaque rôle a les droits de ceux d'en dessous ; les permissions sont écrites
dans `server/src/modules/auth/domain/roles.js`, que Kibôtos vérifie à chaque appel de service.
Le rôle vient du **membre de l'équipe** : celui d'un compte de collectionneur
n'ouvre plus rien.

### Circuit de validation

`draft` → envoi → `pending` → `published` ou `rejected` (commentaire exigé).

- Un envoi est **assigné à une personne précise**, de rang strictement
  supérieur (administrateur au moins ; super administrateur pour une
  catégorie). Personne ne valide son propre envoi. On peut retirer un envoi,
  ou le réassigner.
- Qui modifie quoi : publiée → super administrateur ; en validation → super
  administrateur ou validateur assigné ; brouillon ou refusée → son auteur ou
  un administrateur.
- **Chaque écriture est signée** `{ _id, username, displayName, role }` avec
  sa date et son heure, et le journal (`auditLogs`) garde le détail
  avant → après. Un contributeur n'y voit que ses propres actions.
- Le **prix** d'une carte publiée ne change que par le super administrateur ;
  la valeur retenue (+60 %, section 10) suit dans toutes les collections.

### Booster d'une série

Combien de cartes un **lot d'ajout** accepte pour une série avant validation,
comme un booster qu'on ouvre : `series.booster = { size, countRepeats }`.

- `size` de 1 à 50 ; `null` = aucun réglage : **50**, répétitions non
  comptées. `boosterOf()` (`series/domain/booster.js`) rend toujours le booster effectif, avec
  `custom` ; la fiche, le deck et l'export d'une série le portent.
- `countRepeats` : une carte saisie deux fois compte-t-elle deux fois ? Non :
  un lot pèse ses **cartes différentes** ; oui : tous ses **exemplaires**.
- Réglé dans l'**administration** pour une série du catalogue (mêmes droits
  que le reste de la série, journalisé) ; par son **propriétaire** pour une
  série privée (réglages de la série, ou `booster` dans le JSON d'import). Un
  collectionneur qui l'envoie sur une série du catalogue reçoit 400.
- **Le serveur fait foi** : `POST /api/collection/batches` refuse, avant
  toute écriture, un lot dont une série dépasse son booster — série par
  série dans un lot mêlé. Une correction de ligne n'est refusée que si elle
  **alourdit** un lot déjà trop lourd : un booster abaissé après coup ne
  bloque pas les anciens lots. Un lot compte au plus 200 lignes.
- **Règne Delta : 10 cartes différentes.** Jusqu'à la 2.0.4, tout lot
  s'arrêtait à 10 cartes différentes ; `migrateBoosters.js` a donné ce
  booster, une seule fois, à chaque série qui existait avant la 2.0.5 (marque
  `boosters-2.0.5` dans `migrations`). Les séries créées depuis ont 50.

### Limite de classeurs par compte

**La règle complète est en section 22 depuis la 2.5.0** : nombre et capacité,
réglés dans le back-office. Sans réglage publié, ce qui suit s'applique.

Combien de classeurs un compte tient dans « Mes séries » : **3 par défaut**.
Un classeur = une série suivie faite une fois ; une série suivie faite trois
fois en prend trois (section 7). `server/src/modules/binders/services/binderQuota.js`.

- Le **défaut** se règle dans le back-office (« Compte gratuit et VIP ») ; un
  compte précis peut recevoir sa propre limite (`users.maxBinders`, `null` = le
  défaut). Réservé au super administrateur, journalisé.
- **Seule une hausse est refusée** (409, avant toute écriture) : suivre une
  série, ou la faire une fois de plus. Une baisse passe toujours, et une
  limite abaissée ne retire rien — un compte au-dessus garde tout, il ne peut
  plus en ajouter.
- Une série importée (série privée, classeur, collection) ou créée sans
  classeur libre **entre quand même, sans être suivie** : les cartes ne se
  perdent jamais, la réponse porte un `warning`.
- `GET /api/series/binders` → `{ used, max, remaining, custom }` : « Mes
  séries » l'affiche, les réglages d'une série bornent le nombre de fois, le
  mobile le montre dans « Mes classeurs ».

### Séries privées et visibilité

- Un collectionneur importe **sa propre série** (JSON, visuels en ZIP ou en
  base64) : `ownerId` = lui, il est seul à la voir. Ses visuels vont dans
  `storage/<compte>/<série>/` et sont servis par `/media/…` à lui seul.
- Une série est visible si elle est publiée au catalogue, ou si elle est à
  soi. Sinon : **404**, jamais 403 — on ne confirme pas qu'elle existe.

### Classeurs

`GET /api/binders/:seriesId/export` rend un fichier `kibotos-binder/1` :
la série, les réglages du classeur, les cartes possédées et, pour une série
privée, sa définition (visuels compris avec `?images=1`).
`POST /api/binders/import` le recharge : `merge` complète jusqu'à la quantité
du fichier — le recharger deux fois ne double rien —, `add` ajoute.

### L'administration, une application à part

Jusqu'à la 2.4.0 : une page de l'application web, servie sur `/admin`. Depuis la 2.5.0 :
le **back-office**, section 22.

### API de l'application mobile

Toute l'API des collectionneurs est aussi servie sous **`/api/v1`**, avec un
jeton `Bearer` : l'application mobile (section 19) s'y branche.

**L'administration n'est jamais ouverte au mobile** (décision de l'architecte,
18 décembre 2026) : depuis la 2.5.0, aucune route publique n'administre, ni
sous `/api`, ni sous `/api/v1`. Vérifié par `api.test.js`.

### Limites connues

- **Les écritures d'un compte passent l'une après l'autre** (`inTurn`, 2.8.0) :
  presque toutes relisent un document pour le réécrire. Cette file, le cache et
  le limiteur vivent **en mémoire, par processus** : une seule instance
  (PM2 en `fork`, 1 instance). Plusieurs instances demanderaient Redis ou
  équivalent.
- MongoDB en standalone : **pas de transactions**. Une écriture en plusieurs
  temps interrompue (import, publication) peut laisser un état partiel ;
  `POST /api/stats/recompute` remet les compteurs du compte à plat.
- Les visuels du catalogue (`public/images/`) sont publics, ceux d'un
  brouillon compris : il faut deviner leur adresse, mais rien ne l'interdit.

## 19. Application mobile

Demandée par l'architecte le 17 décembre 2026. L'espace collectionneur, **sans
administration**, dans les **sept thèmes** des maquettes, choisis et changés
dans les **Réglages**. Elle s'ouvre dans un navigateur (`/mobile/`, servie par
Kibôtos) et se compile en APK Android par **Capacitor 9**. Guide complet :
`mobile/README.md`.

### Comment elle est faite

- **Les sources sont dans `mobile/app/src/`**, en modules courts : `noyau/`,
  `parties/` (à la demande), `themes/<id>/`. `npm run mobile:assemble` en fait
  les scripts de `mobile/app/www/`, versionnés et servis tels quels ; ne jamais
  les modifier à la main. `npm run check` échoue s'ils ont vieilli.
- **Le noyau** (`src/noyau/`, servi en `www/kb/kb.js`) fait tout ce que les thèmes partagent : API,
  session, chargement des données, écritures, Réglages, bouton retour
  d'Android, couleur des barres du système. Ses écrans communs (entrée,
  Réglages, messages) vivent dans un **Shadow DOM** (`#kb-systeme`) : aucun
  style de thème ne les atteint, et ils n'en altèrent aucun. Ils s'habillent
  par `themes/<id>/systeme.css` (2.10.0) : palette, lettre, rayon, un ornement.
- **Les thèmes** (`www/themes/<id>/`) sont les maquettes de `mobile/designs/`,
  copiées puis branchées : ils lisent `window.KIBOTOS`, que le noyau remplit,
  et écrivent par `window.KB` (`ajouterLot`, `ajouterExemplaire`, `favori`).
  L'écran répond tout de suite ; si le serveur refuse, un message le dit et la
  page se recharge pour redire l'état réel.
- Les menus délèguent au noyau par `data-kb="reglages|catalogue|serie:<id>|classeur:<id>:<n>|couvertures|couverture:<id>:<n>|reglages-classeur|livre|tous-les-classeurs|choisir-classeur|ceder:<index>|carnet|verifier|historique|retour|camera"`,
  ou par `KB.aller(…)` quand le menu doit d'abord se refermer.
- **Menus allégés (2.2.0)** : chaque thème n'offre plus que ses écrans
  (accueil, Mes séries, Mes classeurs, Mes cartes, ajout), le catalogue et
  les Réglages. Doublons et favoris sont des filtres de « Mes cartes » ;
  **céder** une carte se fait sur sa fiche (`data-kb="ceder:<index>"`,
  feuille « Céder cette carte » : type, quantité, carte reçue, prix,
  personne, lieu, note, récapitulatif à confirmer) ; **l'historique**
  (`data-kb="historique"` : lots et sorties, annulables) s'ouvre depuis
  « Mes cartes » et les Réglages. Ni inventaire ni import sur le mobile, et
  plus aucune entrée « bientôt disponible ».
- **Le tirage d'une carte ajoutée** (2.8.0) : `KB.lot.puce(l)` pose sur la ligne
  du lot de chaque thème la puce « Standard / Reverse », `l.tirages` les porte,
  et le lecteur les demande sur la carte reconnue.
- **Tests** : `e2e/mobile.test.mjs` pilote les sept thèmes (2.8.0), et
  `e2e/mobile-legibility.test.mjs` mesure chaque écran dans quatre formats
  (2.10.0) ; un écran de thème qui change s'y vérifie.
- **Le classeur à la taille de l'écran** (2.10.0) : `KB.caler()` lui donne toute
  la place entre son en-tête et les commandes ; le thème ne marque que trois
  éléments (`data-kb-cadre`, `-suite`, `-sol`).
- **Lisibilité (2.2.0)** : aucun texte sous 11 px dans un thème, 12 px pour
  les libellés ; le jargon d'un thème habille les titres, jamais un chiffre ni
  une action (« pochettes vides », pas « pochettes éteintes ») ; un bouton qui
  n'est qu'une icône porte aussi son nom quand il ouvre autre chose qu'un
  geste évident (« Pages », « Filtres »). Chaque écran se mesure : débordement,
  texte coupé ou caché sous les commandes fixes, cibles de 40 px au moins,
  contraste 4,5:1.
- **Balayer** d'une carte à l'autre sur la fiche : le noyau suit le geste
  (franchement horizontal) et active `[data-kb-carte="precedente|suivante"]`,
  que chaque thème pose sur ses boutons.
- **Retour d'une fiche de carte** : le lien porte `data-kb="retour"` et le
  libellé de `KB.retourFiche()` (« Classeur », « Mes cartes »…). Le noyau
  numérote chaque entrée de l'historique (`kbId` dans `history.state`, la
  chaîne dans `sessionStorage kb.parcours`), remonte jusqu'à la première page
  qui n'est pas une fiche et y revient par `history.go(-pas)` : la page du
  classeur où l'on a touché la carte, même après « carte suivante », sans
  empiler d'entrée. Fiche ouverte directement : « Mes cartes ». Arcade
  revient par son bouton B, ses flèches remplaçant l'entrée.
  **Piège (2.1.0)** : Chrome et le WebView ne comptent pas plus de **50**
  entrées (`history.length` plafonne) ; passé ce cap, la chaîne prenait chaque
  nouvelle page pour un remplacement et sautait le classeur. `retourFiche()`
  lit d'abord l'historique du navigateur (**Navigation API**,
  `navigation.entries()`), juste à toute longueur ; la chaîne ne sert plus
  que de repli. Vérifié après 60 écrans dans les sept thèmes.
- **Sons et vibrations** (2.1.0) : `KB.effet('page' | 'ajout' | 'lot' |
  'prise' | 'refus')`. Chaque thème a sa voix, **synthétisée par WebAudio** dans
  `src/noyau/sons.js` (`VOIX`) : aucun fichier de son (règle 4). Le noyau joue lui-même
  le changement d'écran, le lot validé, le refus du booster et le +1 d'une
  fiche ; chaque thème appelle `KB.effet('page')` en tournant la page et
  `KB.effet('ajout')` en mettant une carte au lot. Réglages : `kb.son.volume`
  (0 à 100, 50 par défaut, 0 = muet), `kb.son.quand` (les moments),
  `kb.vibration` (`navigator.vibrate`, permission `VIBRATE` d'Android).
- **Beaucoup d'exemplaires** : `KB.repartition(cartes)` groupe la répartition
  « par nombre d'exemplaires » au-delà de 8 (1, 2, 3, 4, 5–9, 10–19, 20–49…,
  la dernière ouverte : 200+) ; six thèmes l'affichent, Feu garde ses sept
  niveaux (×7+), qui portent ses filtres. Les marques d'exemplaires d'une
  fiche sont plafonnées, le nombre écrit dit le reste : un élément plus large
  que l'écran élargit la page et la garde dézoomée aux écrans suivants.
- Changer de **thème** recharge sur `themes/<id>/index.html` ; changer de
  **série** aussi. Le thème est gardé dans `localStorage` (`kb.theme`).
- **Le serveur** : l'APK joint `SERVEUR_PAR_DEFAUT` (`src/noyau/config.js`, écrit par
  `npm run mobile:serveur`), aujourd'hui `https://kibotos.cephalosophie.com` ;
  un serveur choisi dans l'application (`kb.serveur`) l'emporte.

### Le grand classeur, le mur, le carnet (2.9.0)

Demandés par l'architecte le 31 décembre 2026 ; détail dans `docs/mobile.md`.

- **Téléphone couché : deux pages. Debout : une.** Le classeur suit le
  téléphone. Une **icône** passe à l'autre affichage, comme sur une vidéo, même
  rotation verrouillée (`KbPosePlugin`) ; elle tient jusqu'à ce que le
  téléphone soit vraiment tourné dans ce sens. Les Réglages fixent l'un des deux.
- **Un moteur, sept habits** : `kb/livre/`, `kb/mur/`, `kb/carnet/` sont au
  noyau, `themes/<id>/livre.css` les habille. Ces écrans ne s'écrivent pas sept
  fois.
- **Les règles du serveur ne se récrivent pas sur le téléphone** :
  `src/parties/regles.js` les importe du serveur et du web.
- **Vérifier** (`KB.lecteur.verifier()`) : un second scan, à part de l'ajout. Il
  dit si on a la carte, combien et où. **Il n'écrit rien et ne compte aucun
  scan.** `mobile/LECTEUR.md`, section 19.
- Le **rayon** s'arrête à 60 livres ; au-delà, « Tous mes classeurs ».

### Classeurs et booster

- **Deux étagères, deux écrans** (depuis la 2.0.6), construites par le noyau
  (`construireClasseurs`) : **Mes séries** (`#/series`, `K.mesSeries`), un
  classeur par série marqué ×N ; **Mes classeurs** (`#/classeurs`,
  `K.mesClasseurs`), un par fois, chacun à sa couverture. L'entrée du menu
  est « Mes classeurs » : elle mène à l'étagère, **jamais** directement dans
  le classeur de la série affichée, et reste allumée quand un classeur est
  ouvert. Chaque entrée porte sa couverture (`couverture`, `matiere`, `titre`,
  `sous`, `serieNom`, `fois`, `voir`) ; chacun des sept thèmes la dessine à sa
  façon. Dans « Mes classeurs », `sous` dit « Classeur 2 sur 3 » pour une
  série faite plusieurs fois : sans lui, ses classeurs portaient le même
  titre. `K.limiteClasseurs` (`GET /series/binders`) donne « 2 classeurs sur
  3 », `KB.texteClasseurs()` la phrase.
- **La bibliothèque** (2.7.0) : dans les sept thèmes, les deux étagères sont
  un **rayon de livres qui défile à l'horizontale** ; celui du milieu sort et
  montre sa couverture. Recherche, filtres (favoris, en cours, complets, à
  commencer), tri, cœur : `KB.bibliotheque`, `KB.rayon` (`docs/mobile.md`).
  Avant, tous les classeurs se partageaient la largeur de l'écran : douze
  classeurs, 20 px chacun.
- **Ouvrir le classeur n** (`data-kb="classeur:<id>:<n>"`, `KB.ouvrirClasseur`) :
  le deck est présenté au niveau n (`qty = max(0, quantité − (n − 1))`, la
  vraie quantité dans `qtyTotale`), sous un bandeau système « Classeur n ·
  titre » dont la croix ramène au classeur 1. Gardé par série dans
  `localStorage kb.niveau.<id>`.
- **Couvertures de n'importe quel classeur** : `KB.habiller(id, n)` ou
  `data-kb="couverture:<id>:<n>"` ouvre l'éditeur (couleur ou matière, titre,
  informations, un onglet par classeur de la série) pour toute série suivie,
  pas seulement l'affichée ; `data-kb="couvertures"` ouvre la liste de tous
  les classeurs dans les Réglages (`#kb-classeurs`). La **mise en page** n'y
  est pas proposée : chaque thème garde sa forme de classeur.
- **« Mon classeur »** (2.9.0, « Ce classeur » avant elle) : l'icône **palette**
  de l'en-tête du classeur, dans les sept thèmes
  (`data-kb="reglages-classeur"`), ouvre tous les réglages de la section 9,
  enregistrés sur le serveur et partagés avec le web. Jusqu'à 6 × 6 : une carte
  trop petite se lit dans le grand classeur, qui s'agrandit à deux doigts.
- **Pochettes transparentes** : chaque thème marque ses pochettes vides
  `data-kb-poche="<numéro de pochette>"`
  (`KB.classeur.poche`) ; un `MutationObserver` du noyau y pose
  `.kb-fantome` — le dos ou le recto vu au travers, la règle de
  `seeThroughPosition` (section 9), effacé et flou selon la profondeur. Le
  dos vient du deck (`series.dos`) ou d'un SVG du noyau.
- **Classeur de l'accueil** : l'accueil de chaque thème dit le classeur
  affiché et en change (`data-kb="choisir-classeur"`, feuille « Choisir le
  classeur ») ; l'étoile en fait celui de l'accueil (section 18).
- **Booster** : tout ajout au lot passe par `KB.booster` (`accepte`,
  `charge`, `plein`, `refus`), au clavier, aux boutons + et à la caméra.

### Ce que le serveur lui fournit

| Besoin | Réponse |
|---|---|
| Une série d'un seul tenant | `GET /api/v1/series/:id/deck` : la série, ses compteurs, toutes ses cartes (3 000 au plus) avec quantité, favoris, premières et dernières dates |
| Session sans cookie | connexion avec `client: 'mobile'` → jeton `Bearer`, gardé sur le téléphone |
| Requêtes depuis l'application native | CORS limité à `KIBOTOS_APP_ORIGINS` (`http://localhost`…), **jamais** avec cookie |
| Visuels d'une série privée | liens signés HMAC (`media/services/signedLinks.js`), 24 h, par dossier `<compte>/<série>` : une balise `<img>` n'envoie pas de jeton |
| Pixels des visuels (lecteur de cartes) | CORS sur `/images` et `/media` pour les seules origines de l'application |
| Une carte par sa référence | `GET /api/v1/cards/identify?id=DLR-fr-007/103` : la carte, sa série, la quantité ; la sienne d'abord, sinon publiée, sinon **404** |
| Les pages | `/mobile/` → `mobile/app/www`, sans cache pour le HTML et le JS ; `camera=(self)` et `'wasm-unsafe-eval'` (le moteur de lecture) sur ce seul chemin |

Tout cela est couvert par `server/test/mobile.test.js`.

### Lecteur de cartes (caméra)

Demandé par l'architecte le 18 décembre 2026 ; objectif, architecture,
décisions et mesures dans **`mobile/LECTEUR.md`**.

- **Identifiant de carte** `cards.identifier` = `<CODE>-<langue>-<numéro
  imprimé>`, soit **`DLR-fr-007/103`** : calculé par `cards/domain/cardIdentifier.js`,
  recalculé pour toute la série par `refreshSeriesCatalog` (donc après chaque
  écriture du catalogue), rattrapé au démarrage par `migrateIdentifiers`.
  Index `{ identifier, ownerId }` **non unique** (deux séries privées peuvent
  porter le même code).
- **Le viseur** (2.3.0, `www/kb/lecteur.js`, chargé à la demande) : plein
  écran, en Shadow DOM, **un seul cadre**, celui de la carte (le cadrage
  Référence et le zoom ont été retirés). Dès qu'une carte y entre, une
  **rafale** de 6 images est prise en 0,9 s ; « Analyse… » et un trait qui
  balaie la carte ; l'utilisateur peut relâcher. Illisible : il recommence
  seul. Les consignes sont des **couleurs et des gestes** (vert reconnue,
  orange à refaire, bleu autre série ; les coins qui s'écartent = « Plus
  loin »), jamais une phrase à lire en visant.
- **Le rideau** (2.7.0) : les images prises, une scène **opaque**, dessinée
  pour chaque thème (`themes/<id>/analyse.js`), cache la caméra, avec un déclic
  et une vibration : « C'est bon, relâchez ». La caméra ne se revoit qu'à la
  réponse (`mobile/LECTEUR.md`, section 18).
- **La carte reconnue entre aussitôt dans le lot** (bulle verte « +1 », « +2 »
  si déjà prise ; une bulle chasse l'autre) et s'affiche **en grand** :
  **Confirmer** la garde, **Annuler** la retire, puis la carte suivante. Le
  retour d'Android vaut Confirmer. En bas, les cartes prises avec ×n (un
  toucher en retire une) et Valider. La lecture attend que la carte **parte**
  ou qu'une **autre** la remplace (nom ou numéro lus en veille).
- **Deux moteurs, le même viseur.** Dans l'APK, **`KbCameraPlugin.java`** :
  CameraX sous la page rendue transparente (`html.kb-scan-natif`), et
  **ML Kit Text Recognition v2**, embarqué, qui lit toute la carte (nom
  compris). La décision (`identifier()`) croise le **nom** (lignes du haut, à
  une lettre près) et le **numéro** ; un numéro que le nom contredit n'est
  jamais retenu. Dans un navigateur, le repli : getUserMedia et
  **Tesseract.js** (copié dans `www/vendor/tesseract/` par `tools/vendor.mjs` —
  ses fichiers pointent par défaut vers un CDN : toujours lui donner les
  chemins locaux), sur la bande de la référence, l'image confirmant.
- **Règle d'or : ne jamais ajouter une mauvaise carte.** Toute carte retenue
  est **montrée en grand** avant d'être gardée : l'utilisateur la confirme.
- **ML Kit** : gratuit ; les images ne quittent pas le téléphone, mais Google
  reçoit des **mesures d'usage** (modèle du téléphone, version, latence,
  erreurs), sans option pour les couper. **Décision de l'architecte** : les
  déclarer à Google Play et aux utilisateurs ; **qui refuse n'a pas la
  caméra** et garde la saisie au clavier. L'accord se demande avant la
  première lecture et se change dans les Réglages (`kb/accord.js`, 2.8.0 ;
  `docs/juridique.md`, sujet 4). Son moteur pèse 11 Mo
  par architecture : `abiFilters` limite l'APK à `arm64-v8a`, `armeabi-v7a`,
  `x86_64` (47,5 Mo en débogage).
- `KBLecteur.diagnostic()` (moteur, résolution, dernières durées),
  `KBLecteur.identifier(lectures)` (la décision sur des lignes simulées),
  `KBLecteur.repondre(oui)` et `KBLecteur.apercu()` servent aux essais à
  distance ; chaque étape émet un événement `kb-lecteur` (`prise`,
  `lecture`, `rafale`, `ajout`, `confirme`, `annule`…).
- Chaque thème branche son lot par `KB.lecteur.brancher({ ajouter, retirer,
  valider })` et s'habille par les variables `--lecteur-*`.
- La caméra exige une page sécurisée : APK, `127.0.0.1` ou le site en ligne
  (HTTPS), pas un téléphone en `http://192.168.x.x` (décision Q7). Android :
  permission `CAMERA`, relayée par Capacitor.

### Reconnaître les cartes à la caméra

Repris par l'architecte le 20 décembre 2026 (branche `kibotos-006`) : corriger
le lecteur web, le mesurer sur son téléphone, puis trancher Q10. Mesures dans
**`mobile/LECTEUR.md`**, section 16.

- **Pourquoi rien n'était lu sur le téléphone** : pour la caméra arrière, le
  WebView ouvrait « camera 2 », **sans mise au point** (`focusMode`
  `['manual']` seulement) ; la référence restait floue à toute distance. Le
  lecteur choisit maintenant une caméra arrière qui fait la mise au point, la
  principale d'abord (`cameraQuiFaitLePoint`, retenue dans
  `kb.lecteur.camera`). Sur elle, 5 cartes lues justes en 2 minutes, aucune
  fausse.
- **Pourquoi c'était lent** : la veille recopiait l'image 4K toutes les
  150 ms et saturait le téléphone (7 s par lecture). Elle se cale sur son coût
  (`veille()`) : ≈ 1 s par lecture.
- **Le téléphone chauffe** : 48 °C et alerte thermique après 40 minutes de
  caméra 4K et de lecture continue. Argument pour le moteur natif (Q10).
- **Piste de l'architecte, étudiée et mesurée** dans
  **`docs/identification-des-cartes.md`** : reconnaître la carte à une
  **fiche** par carte (mots lus, nom, illustrateur, empreinte d'image) : 97 %
  trouvées sans hésiter, 0 erreur, sur 299 photos simulées. Le nom seul
  n'identifie que 49 % des cartes (31 Pikachu dans 30C).
- **OCR sur le serveur** : possible, Tesseract 0,4 s et 150 Mo par carte
  (mesuré) ; PaddleOCR (≈ 2 Go) ne tient pas sur le serveur.
- **Q10 tranchée** (2.3.0) : **sur le téléphone**, CameraX et ML Kit dans
  l'APK — choix de Claude sur la délégation de l'architecte (« choisir un
  autre OCR »), qu'il peut renverser ; le serveur n'a pas d'OCR. **Q9 sans
  objet** : le cadrage Référence n'existe plus. `mobile/LECTEUR.md`,
  section 17.
- **Mesuré sur le téléphone** (2.3.0, 20 décembre 2026) : 26 cartes au moins
  reconnues justes en ≈ 15 minutes, aucune annulée, la 126/103 secrète
  comprise ; ≈ 2 s de la carte posée à la fiche ; 45 °C, état thermique 2.
  Pas encore : une série entière, les six autres thèmes sur le téléphone.

### Pièges connus

- **Android 17 (API 37) isole le réseau local** : sans la permission
  `ACCESS_LOCAL_NETWORK`, le WebView ne joint aucun serveur de la maison,
  même en HTTP autorisé (« Failed to fetch », alors que `nc` passe).
  `MainActivity` la demande au démarrage.
- `androidScheme: 'http'` : la page native a l'origine `http://localhost` et
  peut joindre un serveur HTTP sans contenu mixte. Un serveur en ligne
  passera en HTTPS.
- `WebView.canGoBack()` ignore les changements d'ancre : le retour d'Android
  tente `history.back()` et, faute d'historique, remonte à l'accueil.
- Les barres du système suivent la couleur **peinte en haut de l'écran**
  (dégradés compris), pas une couleur par thème : mer change de fond avec la
  profondeur.
- Icône et écran de démarrage : `node mobile/app/tools/icones.mjs`, tirés de
  `www/kb/icone.svg`.

### Limites voulues

- **Seulement l'espace collectionneur** : aucun écran d'administration, et
  **aucun lien** vers la version web — elle mène à l'administration.
- Les écrans portent sur **la série affichée**, sauf le mur, le carnet et
  « Vérifier », qui portent sur toutes.
- **Rien de la 2.9.0 n'a été essayé sur un vrai téléphone** : ni la rotation,
  ni `KbPosePlugin` (vérifié par le compilateur, jamais dans une APK), ni « Vérifier » avec de
  vraies cartes.
- Au classeur n ≥ 2, les quantités affichées sont celles du niveau : une
  carte détenue 4 fois s'y lit ×3.
- Le contraste des couvertures est mesuré sur le web, pas sous les effets
  propres à chaque thème mobile (le haut éclairci de La forge, par exemple).
- Inventaire, import et sauvegardes restent dans la version complète ; les
  Réglages le disent.
- Le lecteur de cartes a été mesuré **deux fois** sur le téléphone de
  l'architecte, avec Tesseract : illisible le 19 décembre 2026 (caméra sans
  mise au point, veille trop lourde), 5 cartes lues justes en 2 minutes le
  20, après correction ; jamais sur une série entière (`mobile/LECTEUR.md`,
  section 16). Le viseur 2.3.0 (rafale, ML Kit) l'a été une fois, dans le
  seul thème Arcade : 26 cartes au moins, toutes justes (section 17).
- Pas d'iOS (Xcode ne tourne pas sous Linux).
- Chaque nouvel écran **de thème** s'écrit **sept fois** (`OBJECTIF.md`, Q8) ;
  un écran du noyau, une.

## 20. En ligne et version

Demandé par l'architecte le 18 décembre 2026. Guide complet, pièges et retour
arrière : **`deploy/README.md`**.

- **<https://kibotos.cephalosophie.com>** : VPS AlmaLinux 217.160.186.250,
  `/opt/kibotos`, PM2 `kibotos` (Node 24 de nvm) sur `127.0.0.1:4300`, Nginx et
  Let's Encrypt devant, MongoDB du serveur, base et utilisateur `kibotos`.
  Secrets dans `/opt/kibotos/.env`, nulle part ailleurs.
- **`KIBOTOS_ENV=prod`** doit figurer dans ce `.env` (exigé depuis la 2.6.0) :
  `npm run deploy` s'arrête avant de rien copier sinon.
- **Mettre à jour** : `git push origin main`, puis `npm run deploy -- --avec-backoffice`
  (ou `--sans-backoffice` : le site n'a alors plus d'administration). **La
  première fois** : `bash deploy/installer-backoffice.sh <identifiant>`, qui
  installe aussi le back-office. **Ce qui
  part est `origin/main`** (depuis la 2.0.6), extrait par `git archive` et
  construit dans un dossier temporaire ; le script refuse si ce dossier n'est
  pas exactement `origin/main` (rien de non commité, rien de non poussé). Il
  ne copie ni n'efface ce qui n'existe que là-bas (`.env`, `backups/`,
  `logs/`, `storage/`, `public/images/s/`), ne relance que `kibotos`, écrit le
  commit dans `/opt/kibotos/REVISION` et attend la nouvelle version sur
  `/api/health`. Revenir en arrière : `git revert`, push, deploy.
- **Deux bases depuis le 18 décembre** : la locale (`pokedex`) a été copiée une
  fois sur le serveur ; depuis, chacune vit sa vie. Le téléphone écrit sur le
  serveur. Recopier la locale écraserait le serveur.
- `KIBOTOS_SANS_DOCKER=1` sur le serveur : le lanceur n'y démarre jamais Docker.
  Il ne le démarre d'ailleurs, partout, que pour la base locale du port 27019.

### Version

**Une seule source : `version` du `package.json` racine** (2.10.0 au
1er janvier 2027). Chaque version a son entrée dans **`CHANGELOG.md`**.

- `npm run version:set -- 2.1.0` la recopie là où elle ne peut pas être lue :
  `client/`, `backoffice/server/`, `backoffice/front/` et `mobile/app/`
  (`package.json` et verrous ; l'application mobile, qui lit la sienne, est
  réassemblée), `versionName` et `versionCode` d'Android
  (`majeure × 10000 + mineure × 100 + correctif` : Android refuse une mise à
  jour dont le code recule). `npm run version:check` dit où elle diverge ;
  `server/test/version.test.js` le vérifie.
- Elle s'affiche dans le web (barre latérale, connexion, feuille « Tout
  Kibôtos »), le back-office (pied de menu), le mobile (entrée,
  Réglages, avec celle du serveur) ; `/api/health` la donne.
- **Quel chiffre monter** : le correctif (2.0.7 → 2.0.8) pour une correction ;
  la mineure (2.0.7 → 2.1.0) quand une fonction nouvelle apparaît (sons et
  vibrations) ; la majeure si des données ou l'API changent de façon
  incompatible.
- Ne pas nommer un script npm « version » : npm l'appellerait pendant
  `npm version`.

### Migrations de données

Elles vivent dans `server/src/bootstrap/migrations/` et passent **au démarrage
du serveur**, en local
comme en ligne : `npm run deploy`, qui relance `kibotos`, les applique donc
d'elle-même, après la sauvegarde automatique du démarrage. Chacune est
idempotente : reconnaissable à ses données (prix, identifiants) ou marquée
dans la collection `migrations` (boosters, `categories-2.2.0`,
`objectifs-2.7.0-<code>`).

### Sauvegardes du serveur

Chaque jour, une copie complète dans `backups/quotidiennes/`, gardée
`KIBOTOS_BACKUP_DAYS` jours (30 ; 0 : aucune). C'est ce que promet la page
`/supprimer-mon-compte` : l'allonger, c'est corriger cette page. Elles sont
**sur le même disque** que la base : `npm run backup:fetch` les rapporte sur
l'ordinateur de l'architecte. `/api/health` dit `backup: "late"` quand il en manque.

## 21. Vitrine

Demandée par l'architecte le 21 décembre 2026 (2.4.0), refaite à sa demande le
1er janvier 2027 (2.10.0) : Kibôtos présenté aux visiteurs comme **un vrai
classeur à pochettes noires**, avec de **vraies cartes** de Règne Delta et du
30ᵉ Anniversaire et de **vraies captures** de l'application, en français et en
anglais. Une application à part : `client/vitrine.html` → `src/vitrine/`.
Détail : `docs/vitrine.md`.

### Qui voit quoi

| Adresse | Sans session | Avec session |
|---|---|---|
| `/` | la vitrine | l'application |
| `/decouvrir` | la vitrine | la vitrine (« Bonjour », « Ouvrir ma collection ») |
| une autre page | l'application, qui renvoie vers `/decouvrir?suite=<page>#entrer` | l'application |

- `/` dépend du cookie : `Vary: Cookie` et `Cache-Control: no-cache`
  (`app.js`) ; sans eux, un cache servirait la vitrine à un compte connecté,
  ou l'inverse. Toutes les pages HTML partent sans cache.
- L'application ne renvoie **que** vers `/decouvrir`, jamais vers `/` : en
  développement, Vite sert l'application à `/` quelle que soit la session,
  et la boucle serait sans fin.
- Après la connexion, retour à `suite`, accepté seulement s'il commence par
  un seul `/` (`suiteSure()`, `entree/`) : jamais vers un autre site.
- `KIBOTOS_CLIENT_DIST` change le dossier du front servi : les tests y posent
  trois pages factices (`server/test/vitrine.test.js`).

### Le classeur

- **Ordre** : couverture → page 0 (le carton noir : se connecter, créer un
  compte) → 1 → … → 13 (le carton arrière) → **dos** : « Cephalo Sophie, la
  maison de Kibôtos », avec le lien vers <https://cephalosophie.com> — un
  lien, pas une ressource chargée : la règle 4 tient.
- **Sept sections, sept lettres** : Κ Ι Β Ω Τ Ο Σ. Chacune a sa couleur, celle
  de son intercalaire, de ses fiches et de **la table** sous le classeur
  (`classeur/sections.js`, contrastes mesurés par un test).
- Chaque page a son **ancre**, la même dans les deux langues : un lien ouvre la
  page, et l'adresse suit la page affichée.
- **Le moteur, `livre/`** : des feuillets à deux faces qui pivotent en 3D sur la
  reliure. `perspective()` est dans le `transform` de chacun, et le parent n'a
  pas de `preserve-3d`, pour que `z-index` décide quelle feuille passe dessus.
  Les angles sont posés par `requestAnimationFrame`, pas par React.
- **Deux pages ou une** : deux si la fenêtre fait au moins 900 px de large et
  qu'une page y tient à 340 px ; sinon **une, la même** sur téléphone et sur
  tablette debout, intercalaires et flèches sous le pouce. Un téléphone montre
  ≈ 660 px de haut, barres du navigateur comprises : ce format commande.
- Moins de mouvement demandé : les pages changent sans tourner, et les
  animations attendent qu'on les lance.

### Ce qu'on touche, au lieu de le lire

- Une **carte** sort de sa pochette ; les trois **pochettes vides** de la page
  12 se garnissent jusqu'à « Page complète » ; un **thème** choisi anime le
  téléphone d'en face ; « Coucher le téléphone » ouvre deux pages en plein écran.
- **Rien n'est dessiné.** `scripts/vitrine/captures.mjs` filme l'application sur
  une base jetable et une collection de démonstration. **À relancer quand un
  écran montré change** : rien ne le fait seul.
- MP4 seulement, ≈ 14 Mo au plus, chargés **page par page** : la couverture n'en
  demande aucun.

### Ce que cela engage

Jusqu'à la 2.9.0, la vitrine ne publiait aucune image de carte. **L'architecte
en a décidé autrement** : 29 cartes en grand et des pages entières des deux
séries sont sur une page publique, sans accord de l'éditeur. Le risque et les
replis sont dans `docs/juridique.md`, sujet 1, **à lire avant de mettre en
ligne**.

### Limites connues

- Vérifiée dans Chrome seulement, téléphones et tablette émulés : ni Firefox, ni
  Safari, ni un vrai téléphone.
- Les mentions légales, les CGU et la politique de confidentialité
  n'existent pas encore (`docs/juridique.md`, sujet 7) : leur place est au
  dos du classeur et sur la page 0.

## 22. Back-office, diamants et boutique

Demandé par l'architecte le 22 décembre 2026 (2.5.0). Tout est dans
**`docs/backoffice/`** ; ici, ce qu'il ne faut pas casser.

- **Une application à part**, `backoffice/` : serveur TypeScript (Express,
  Mongoose), interface Angular reprise du back-office de Kýdos, base
  `kibotos_backoffice`, comptes de l'équipe distincts de ceux des joueurs.
- **Un seul écrivain par donnée.** Aucun des deux n'ouvre la base de l'autre.
  Le back-office passe par le **canal de service** de Kibôtos
  (`server/src/app/serviceApp.js`, `127.0.0.1`, port de Kibôtos + 10, clé
  `KIBOTOS_SERVICE_KEY`), **jamais relayé par Nginx**.
- **Kibôtos n'appelle jamais le back-office.** Il reçoit ses réglages par
  **publication** et en garde la dernière : back-office arrêté, les joueurs ne
  voient rien. Sans publication, tout est comme avant la 2.5.0.
- **Une opération = une écriture** : débit et livraison dans le même document
  `wallets`, avec un `opId` qui ne compte qu'une fois (pas de transactions).
- **Diamants** : une fois par jour (heure de Paris), à l'ouverture de Kibôtos.
- **Classeurs** : chaque emplacement a une capacité en cartes ; seule une
  hausse est refusée, rien n'est retiré.
- **Scans** : limite par jour, comptée quand la carte entre dans le lot,
  déclarée par le téléphone. **La saisie au clavier reste libre.**
- **Un module par répertoire**, au serveur comme à l'interface ; un type de
  fichier par sous-répertoire, une classe par fichier. Les droits sont dans
  `core/access/`. Ces frontières sont vérifiées par `npm run architecture`.

**Pas fait** : achat en euros (Play Billing, StoreKit) et affichage des
annonces dans l'application mobile ; tests de clés avec de vrais comptes Google
et Apple ; mise en ligne ; double authentification. À trancher :
`docs/juridique.md`, sujet 13.

## 23. Carnet d'échange

Demandé par l'architecte le 31 décembre 2026 (2.9.0), pour les salons et les
bourses : `/api/tradebook`, `/carnet` sur le web, `KB.carnet` sur le mobile.

- **Je cherche** : un exemplaire par classeur, et chaque tirage que l'objectif
  demande. **J'échange** : ce qui reste une fois les classeurs garnis.
  `tradeNeeds()` (`tradebook/domain/tradeNeeds.js`) en décide, seul.
- « En trop » y veut donc dire autre chose que `extraCopies` (section 8) : une
  série faite deux fois garde deux cartes, une reverse qui complète un master
  set n'est jamais proposée.
- Chaque carte dit sa page et sa pochette.
- **Sans réseau** sur le téléphone, avec ce qu'il a gardé (IndexedDB) ; tout
  s'efface à la déconnexion. Noter un échange demande le réseau.

## 16. Historique des besoins exprimés

Pour ne rien perdre entre deux sessions. La page **Fonctionnalités** de
l'application (`/fonctionnalites`) en est le reflet visible et doit être tenue
à jour en même temps que le code.

1. Scraper PokéCardex (cartes 26642 → 26782) : visuels, numéros `01/103` →
   `141/103`, valeurs en euros, JSON + images dans un dossier `103`.
2. Application de gestion : affichage responsive soigné, import de séries par
   JSON (images en ZIP **ou** base64), choix des séries collectionnées,
   cartes manquantes signalées « non possédé », filtres doublons / manquantes /
   acquises, tris (index, date, valeur), vue globale hors série, plusieurs
   listes de favoris, étiquettes filtrables, exemplaires multiples.
3. Fenêtre d'ajout qui ne se ferme pas, 10 cartes par lot maximum, liste
   scrollable à droite sur ordinateur, adaptée sur mobile, avec révision,
   correction, remplacement et incrémentation après validation.
4. Pagination partout. Échelle visée : 5 000 séries complètes, 200 séries
   suivies, 10 000 cartes hors séries suivies.
5. Vocabulaire des compteurs (section 5), bouton « Vérifier une carte »,
   pagination réglable, nombre d'exemplaires lisible, icône de possession.
6. Export / import de la collection, sauvegardes automatiques, **format
   d'import exigé** et refusé en bloc s'il n'est pas conforme.
7. Visuel en **vraies couleurs** au clic sur le détail d'une carte.
8. **Niveaux** : faire une série plusieurs fois, avec priorité automatique des
   exemplaires ; « Mes séries » replié (nombre de fois) ou déplié (une entrée
   par fois).
9. **Module Doublons** filtrable par série et par nombre de duplication.
10. **Vue classeur** : format des pochettes, une ou deux pages, couvertures,
    navigation page à page, page exacte, page d'une carte précise.
11. Séries affichées **avec leurs cartes**, pas seulement des chiffres.
12. Cartes non déclarées ajoutables, séries personnelles nommables, noms de
    niveaux — le nom officiel restant affiché et non modifiable.
13. Les saisies antérieures doivent continuer à fonctionner à l'identique.
14. **Espace inventaire** : vérifier, confirmer, revérifier la synchronisation
    entre l'application et les vraies cartes — en classeur, supplémentaires,
    par série, par favori, par étiquette, avec cartes perdues, contradictions
    et soucis.
15. **Module échange** : céder une carte contre une autre, la donner, la vendre
    (10 centimes par défaut) ou la déclarer perdue, avec confirmation, champs
    facultatifs (personne, lieu, commentaire) et date automatique.
16. **Valeur majorée** : `pc = p + (6 × p) / 10` appliqué partout, y compris en
    base, pour toute valorisation.
17. **Tableaux de bord** riches : un global, un par série, un par collection,
    avec total de cartes, cartes uniques, cartes dupliquées (au-delà du
    premier exemplaire), la plus chère, la plus répétée, la plus rare, les
    favorites, les manquantes.
18. **Classeur** : flèches de page au milieu du classeur avec animation,
    plein écran, et le choix **opaque / transparent** décrit en section 9.
19. **Plein écran sans défilement**, réduit au seul classeur ; sur téléphone
    une seule page, qu'on tourne facilement.
20. **Navigation claire** : menu mobile groupé et lisible, et deux pages de
    séries qui ne racontent plus la même chose (section 14).
21. **Classeur sur petit écran** : une seule page, réglages derrière une
    icône ; option « pages complètes » ; nombre de pages complètes,
    incomplètes, vides ; aller facilement à une page.
22. **Ajout sur téléphone** aussi clair que sur ordinateur, et la carte
    ajoutée **en haut** de la liste.
23. **Couleur du catalogue** choisie parmi des thèmes proposés, et « Mes
    séries » affichée comme des classeurs à ces couleurs, avec leur nom.
24. **Modèle de design** séparé, facile à éditer ou à dupliquer, qui pilote
    l'affichage sur tous les appareils et orientations (menu, animations,
    fenêtres) — section 17.
25. **Kibôtos** : le projet prend ce nom (κιβωτός) ; cette application en
    devient le prototype, le produit visera tous les collectionneurs de cartes
    (`OBJECTIF.md`). Claude y travaille en partenaire honnête, qui contredit
    avec des contre-exemples (« Comment nous travaillons », en tête de ce
    document). Seuls les documents changent : l'application n'est pas touchée.
26. **Sept maquettes mobiles** (`mobile/designs/`), une par thème —
    électrique, plante, mer, sable, feu, craft, arcade —, totalement
    différentes, qui touchent menu, classeur, filtres, icônes et couleurs, chaque
    menu avec son geste propre. Elles ne sont pas branchées à l'application :
    elles servent à choisir la direction de Kibôtos. Cahier des charges commun :
    `mobile/designs/BRIEF.md`.
27. **Kibôtos multi-utilisateur** (section 18) : authentification et
    middlewares ; catégories au-dessus des séries, choisies par chacun ; trois
    rôles d'administration, avec validation assignée à une personne précise ;
    nom, date et heure sur chaque modification ; séries par JSON avec visuels
    en base64 ; séries privées ; export et import de classeurs ;
    administration en application à part (`/admin`) ; PM2 ; base pensée pour
    beaucoup de comptes ; API prête pour une application mobile. Les données
    du prototype appartiennent au compte `ameur`, collectionneur et super
    administrateur.
28. **Application mobile** (section 19) à partir des sept maquettes, générée
    par Capacitor et lançable aussi dans un navigateur ; le thème se choisit
    et se change dans les Réglages de l'espace collectionneur ; aucune
    interface d'administration.
29. **Lecteur de cartes par caméra** (section 19, `mobile/LECTEUR.md`) : sur
    l'écran Ajouter, le champ devient un viseur après la permission du
    téléphone ; il lit la référence en bas de la carte (série, langue,
    numéro) ; chaque carte reçoit un identifiant comme `DLR-fr-007/103` ;
    plusieurs cartes à la suite, une seule traitée à l'écran ; design
    cohérent avec chacun des sept thèmes.
30. **En ligne** (section 20) : Kibôtos déployé par PM2 sur le serveur de
    Cephalo Sophie, sans toucher les applications qui y tournent, sur le
    MongoDB déjà en place, avec la base locale recopiée ;
    `kibotos.cephalosophie.com` en HTTPS ; l'APK régénérée vers le serveur et
    installée sur le téléphone de l'architecte ; une **version** affichée dans
    le web, l'administration et le mobile, mise à jour partout par une seule
    commande (2.0.4).
31. **Booster et classeurs** (2.0.5) : le nombre de cartes d'un lot se règle
    par série dans l'administration (1 à 50, 50 par défaut ; Règne Delta :
    10), avec le choix de compter ou non une carte répétée ; le mobile le
    respecte. Une série faite plusieurs fois s'affiche en autant de
    classeurs, chacun à la couverture choisie (étagère dépliée), ou en un
    seul marqué ×N (repliée) ; une carte ne garnit jamais deux classeurs.
    24 couvertures (couleurs et matières), titre libre, informations
    affichées (série, code, pourcentage, cartes, ×N, valeur) et mise en page,
    dans le web et les sept thèmes mobiles.
32. **Inscription libre, classeurs limités** (2.0.6) : l'inscription reste
    ouverte ; chaque compte tient au plus 3 classeurs par défaut, réglable
    dans l'administration, pour tous ou compte par compte.
33. **Mes séries et Mes classeurs sur mobile** (2.0.6) : deux écrans
    distincts dans les sept thèmes — une série peut compter plusieurs
    classeurs —, l'entrée « Classeur » du menu ne saute plus dans la série
    affichée, et la couverture de **chaque** classeur se choisit, quelle que
    soit la série affichée.
34. **Retour d'une carte agrandie** (2.0.6) : le bouton de la fiche ramène à
    la page d'où on l'a ouverte (la page du classeur, « Mes cartes »…) et le
    dit, au lieu de toujours mener à « Mes cartes ».
35. **Mise en ligne depuis GitHub** (2.0.6) : chaque tâche dans un commit au
    nom de l'architecte, poussé sur `main` ; le serveur est mis à jour depuis
    `main` tel qu'il est sur GitHub, jamais depuis un dossier local.
36. **Série 30ᵉ Anniversaire et 30 000 cartes simulées** (19 décembre 2026) :
    la série (30C, 191 cartes : 158 numérotées, 30 de la Collection
    Classique, 3 Mew RGB) au catalogue Pokémon, avec visuels, prix Cardmarket
    et booster réel de 5 cartes ; 6 000 boosters simulés aux taux
    d'apparition publiés, au compte `ameur`, un lot daté par booster,
    identiques en local et en ligne. Sources, taux, scripts et moyen
    d'annuler : `backups/simulation-30C/README.md` (local seulement).
    PokéCardex n'a pas servi : son `robots.txt` exclut les robots
    d'Anthropic ; la source est TCGdex.
37. **Zoomer sur la référence** (2.0.7) : sur le téléphone, la référence
    restait illisible dans le viseur cadré sur la carte entière ; le viseur
    doit pouvoir zoomer sur la seule référence, sans s'ouvrir aux dimensions
    de la carte.
38. **Reconnaître la carte autrement** (19 décembre 2026) : la référence
    reste trop petite ; étudier la reconnaissance par le nom, les PV, les
    mots et l'image comparés à une fiche par carte, et l'OCR sur le serveur
    par un service indépendant et rapide ; le tout expliqué, avec schémas,
    latence et ressources, dans `docs/identification-des-cartes.md`.
39. **Finir le mobile** (2.1.0) : la version monte selon l'ampleur du
    changement ; dans les Réglages, vibrer ou non et le volume des sons,
    propres à chaque thème, pour une page tournée et une carte ajoutée ;
    une carte ouverte depuis un classeur ramène à sa page du classeur, pas à
    la liste des cartes ; l'accueil tient avec beaucoup de cartes ; « Mes
    classeurs » plus lisible.
40. **Menus allégés, classeur réglable, éditeurs** (2.2.0) : ni import ni
    inventaire sur le mobile ; balayer d'une carte à l'autre ; « Ajouter »
    entier dans Craft ; choisir facilement le classeur de l'accueil et le
    préféré ; depuis une icône sur le classeur, dans tous les thèmes, sa
    couleur, son nom, son format (4 × 3, 3 × 4, 2 × 2…) et ses pochettes
    vides opaques ou transparentes ; des menus moins chargés — doublons et
    favoris sont des filtres, échanger ou céder se fait sur la carte,
    l'historique n'est pas au menu principal ; Pokémon n'est qu'une
    catégorie parmi d'autres (Konami, Panini, Topps…), gérées dans
    l'administration avec leur éditeur. Le back, le mobile et le web.
41. **Améliorer la reconnaissance à la caméra** (20 décembre 2026, branche
    `kibotos-006`) : corriger le lecteur web, puis le mesurer avec de vraies
    cartes sur le téléphone de l'architecte, avant de choisir entre le
    téléphone et le serveur (Q10).
42. **Scanner sans effort** (2.3.0, 20 décembre 2026) : ne plus rester des
    secondes concentré sur la référence ; une rafale de 6 images dès qu'une
    carte est dans le cadre, même mal placée, « Analyse… » avec un trait qui
    balaie, nouvel essai seul si c'est illisible ; un seul cadre, celui de
    la carte ; ajout aussitôt avec « +1 » (ou « +2 ») en vert ; consignes
    par couleurs et gestes ; la carte affichée en grand avec Confirmer et
    Annuler, sans défiler ; des bibliothèques plus puissantes permises si
    leur licence le permet ; un usage fluide, rapide, impressionnant.

43. **Huit catégories et des classeurs de test** (21 décembre 2026) : au
    moins quatre catégories de plus (Dragon Ball, football…), huit au plus ;
    pour chacune, de deux à six de ses séries les plus récentes, prises à
    la source d'origine ou à une source fiable ; au compte de l'architecte,
    au moins cinq classeurs de catégories différentes, deux séries au plus
    par catégorie, chacun avec des cartes obtenues différentes. Données de
    test pour deux personnes ; le souci juridique expliqué dans
    `docs/juridique.md` : ce qui est interdit, et comment le résoudre.

44. **La vitrine** (2.4.0, 21 décembre 2026) : une page de présentation
    inspirée des cartes à collectionner, à la place de la page de connexion
    à l'adresse du site. Le site est un classeur : fermé au milieu de la
    page, il s'ouvre en tournant la couverture ; à gauche de la page 1,
    l'intérieur noir mat de la couverture (la page 0, connexion et
    inscription) ; puis les pages 2-3, 4-5… ; un thème élégant, propre à
    Kibôtos. Des images qui disent les avantages de l'application ; les
    thèmes mobiles simulés sur le classeur Règne Delta, en transparence,
    cartes floutées, sans image, titre, texte, nom de série ni filtre, chacun
    avec son animation de page. Une seule page sur téléphone ; un menu en
    intercalaires de couleur ; au dos, Cephalo Sophie, la maison de
    Kibôtos, avec son lien. En français et en anglais. Tourner la page comme
    dans un vrai classeur : boutons, menu déroulant, défilement ; balayage
    sur téléphone. Toute question tranchée par la solution recommandée.

45. **Documentation technique** (22 décembre 2026) : dans `docs/`, en
    markdown, la documentation de tout le projet — serveur, API, données,
    administration, application mobile, web, vitrine —, pour qu'une IA ou
    un développeur puisse s'y appuyer pour développer, restructurer ou
    corriger. Point d'entrée : `docs/README.md`.

46. **Back-office, boutique et diamants** (2.5.0, 22 décembre 2026, branche
    `kibotos-010`) : sortir l'administration de l'application web dans un
    back-office à part (`backoffice/`), avec sa base, l'interface,
    l'architecture et le menu de celui de Kýdos ; intégrations (AdMob iPhone
    et Android, paiements des stores) ; boutique de classeurs, de jours VIP
    et de scans ; classeurs limités à l'inscription, de différents nombres de
    cartes ; scans par jour des comptes gratuits ; plans à vendre ; des
    diamants à chaque connexion, convertibles en classeur, réglés comme les
    récompenses quotidiennes ; chaque partie dans son module, serveur et
    interface, une classe par fichier ; TypeScript, `.env`, un fichier PM2
    pour tout lancer ; documentation regroupée ; un agent architecte qui
    refuse les mauvaises conceptions ; des milliers de données sans latence.
    Toute question tranchée par la solution recommandée.

47. **Refonte de toutes les parties** (2.6.0, 23 décembre 2026) : une
    architecture, un code, une documentation, une automatisation et des
    environnements (local, dev, test, recette, prod) de niveau professionnel,
    pour le web, la vitrine, le serveur, et le back-office côté serveur comme
    côté interface. L'application se comporte comme avant ; les quelques écarts
    voulus sont dans `CHANGELOG.md`. L'application mobile n'était pas dans la
    demande : elle n'a pas été touchée.

48. **Finir une série** (2.7.0, 30 décembre 2026) : une série est un set
    principal, un master set ou un master ultra set ; des filtres, surtout
    pour le 30ᵉ Anniversaire et Règne Delta, avec le pourcentage et les cartes
    manquantes par objectif, sans perturber le design de chaque thème ; le
    back-office dit lesquels, combien de cartes et lesquelles ; les données
    des deux séries vérifiées auprès de sources officielles ou fiables.
49. **Une bibliothèque** (2.7.0) : sur le mobile, les classeurs comme des
    livres dans une bibliothèque, avec un défilement horizontal ; des
    filtres, retrouver facilement un classeur, en marquer en favori. Chaque
    thème traité à part.
50. **Relâcher la carte** (2.7.0) : dès que les photos sont prises, un écran
    aux couleurs du thème cache la caméra, avec une petite vibration et un
    son, pour qu'on comprenne qu'on peut relâcher et que l'analyse est en
    cours.
51. **Un seul tronc, `mainV2`** (2.7.0, 31 décembre 2026) : les branches de
    l'architecte et celles de Claude réunies en une, à partir de la 2.6.0 ; les
    trois fonctions ci-dessus écrites dans son architecture, l'onglet
    « Objectifs » dans le nouveau back-office. Toutes les décisions déléguées
    à Claude, « soigneusement, à chaque changement » ; `main` n'est pas touchée.
52. **Le projet parfait** (2.8.0, 31 décembre 2026) : « tu fais ton max pour que
    ce projet soit parfait ». Compris comme : chercher ce qui empêcherait
    d'autres que l'architecte de s'y fier, et corriger tout ce qui se finit et
    se teste sans lui. Des exemplaires qui se perdaient en tapant vite, une
    annulation d'échange qui retirait une carte ; le tirage choisi à l'ajout et
    à l'échange ; suppression de son compte, accord avant la caméra, licences ;
    copie quotidienne, plafond d'espace, dépendances à jour ; sept thèmes
    mobiles testés. Ce qui dépend de lui est dans `docs/juridique.md`.
53. **Le classeur comme le vrai, de 2 à 500** (2.9.0, 31 décembre 2026, branche
    `mainV2`) : une application mobile très facile à manipuler dans tous les
    thèmes, et le web aussi ; un affichage parfait des classeurs pour les
    amateurs et les professionnels, de 2 à 500 ; un classeur virtuel identique
    au classeur physique — pages, cartes par page, couleur ; téléphone couché :
    2 pages, debout : une, de lui-même ou par une icône comme sur YouTube quand
    la rotation est verrouillée ; dans les grands événements, échanger,
    trouver vite les cartes manquantes et le nombre de doublons ; un scan à part
    de l'ajout, pour savoir si l'on a une carte et en combien d'exemplaires. La
    demande de mise en ligne a été **retirée** par l'architecte.
54. **La vitrine refaite** (2.10.0, 1er janvier 2027) : la première, « trop loin
    de mes attentes ». De vrais classeurs, sans flouter les cartes ; de vraies
    captures de Règne Delta et du 30ᵉ Anniversaire ; des animations qui montrent
    un classeur feuilleté, avec des pages complètes et des cartes manquantes, dans
    plusieurs thèmes ; une page, et deux pages en plein écran couché ; un design
    hors du commun, sur le web et sur mobile.
55. **Neuf sur dix au moins** (2.10.0, demandé le 31 décembre 2026) : le design et
    les fonctions de chaque thème, le web, une interface riche, fluide et claire,
    la base de données, le code et l'infrastructure. Compris comme : mesurer
    d'abord, corriger, et garder chaque mesure comme test.
