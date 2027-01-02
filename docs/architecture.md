# Architecture

Kibôtos est **deux applications** qui ne partagent aucun code :

- **Kibôtos**, un serveur Node.js (Express) devant une base MongoDB, qui sert
  trois interfaces : l'application web des collectionneurs, la vitrine
  publique et l'application mobile ;
- **le back-office** de l'équipe, avec son serveur, son interface et sa base
  ([backoffice/architecture.md](backoffice/architecture.md)). Il parle à
  Kibôtos par un canal de service ; Kibôtos ne l'appelle jamais.

Il n'y a ni microservice, ni file de messages, ni cache partagé : chaque
serveur tient dans un processus, et c'est voulu (« pas de complexité
inutile », `CLAUDE.md`).

## Vue d'ensemble

```
 Navigateur ─────────┬─ /            vitrine (sans session) ou application web
                     ├─ /decouvrir   vitrine, toujours
                     └─ /mobile/     application mobile, dans un navigateur
 APK Android ─────────── /api/v1     même API, jeton Bearer, sans cookie
 Scripts (npm run …) ─── MongoDB directement (sauvegarde, admin, version)
                                 │
                 ┌───────────────▼────────────────┐
                 │  Express (server/src/app/app.js)│
                 │  en-têtes → session → CSRF →    │
                 │  corps → périmètre → routes     │
                 └───┬──────────────┬─────────────┘
                     │              │
          MongoDB (19 collections)  Fichiers
          base « pokedex » en local public/images/   visuels du catalogue (publics)
          base « kibotos » en ligne storage/         visuels des séries privées
                                    backups/         sauvegardes JSON
```

## Les interfaces

| Interface | Adresse | Code | Construite par | Authentification |
|---|---|---|---|---|
| Application web | `/` (avec session), `/series`, `/collection`… | `client/index.html` → `client/src/` | Vite | cookie `kibotos_session` |
| Back-office | `127.0.0.1:4050` | `backoffice/` ([sa documentation](backoffice/README.md)) | Angular, TypeScript | son propre cookie, ses propres comptes |
| Vitrine | `/` (sans session), `/decouvrir` | `client/vitrine.html` → `client/src/vitrine/` | Vite | aucune (elle connecte par l'API) |
| Mobile dans un navigateur | `/mobile/` | `mobile/app/www/` | rien : servi tel quel | cookie |
| Mobile Android (APK) | `http://localhost` dans le WebView | `mobile/app/www/` + `mobile/app/android/` | Capacitor + Gradle | jeton `Authorization: Bearer` |

Les deux pages web partagent la même compilation Vite (`client/vite.config.js`,
deux entrées) et donc les mêmes composants de base, mais chacune a son
routeur, sa navigation et son état. Le back-office est une
application séparée : aucune adresse publique de Kibôtos n'administre.

## Le serveur

- **Point d'entrée** : `server/src/index.js`. Il charge l'environnement, se
  connecte à MongoDB, crée les index, fait une sauvegarde automatique, passe
  les migrations de données, puis écoute.
- **Application** : `createApp()` dans `server/src/app/app.js`, sans effet de
  bord : les tests l'instancient sur un port libre.
- **API montée deux fois** : `/api` pour le web,
  `/api/v1` pour le mobile. Le mobile garde ce préfixe le
  jour où l'API web changera.
- **Une seconde écoute**, le canal de service (`app/serviceApp.js`,
  `127.0.0.1:4010`), que seul le back-office appelle.
- **Pas de transactions** (MongoDB standalone) : une écriture en plusieurs
  temps interrompue peut laisser un état partiel ; `POST /api/stats/recompute`
  remet les compteurs d'un compte à plat.
- **Les écritures d'un compte passent l'une après l'autre** (`inTurn`,
  appelé par `respond`) : relire, modifier, réécrire est alors sûr. Sans cela,
  seize « + » d'un coup n'enregistraient que huit exemplaires (jusqu'à la
  2.7.0). Les lectures n'attendent pas, deux comptes non plus.
- **Une seule instance** : cette file, la session en cache, le limiteur de
  connexion et le cache des catégories vivent en mémoire du processus.
  Plusieurs instances demanderaient un stockage partagé.

Détail des modules : [serveur.md](serveur.md). Routes : [api.md](api.md).

## Les données

Une base MongoDB, 19 collections, rangées en cinq familles
([donnees.md](donnees.md)) :

| Famille | Collections | Écrites par |
|---|---|---|
| Comptes | `users`, `sessions` | inscription, back-office, connexion |
| Catalogue partagé | `categories`, `series`, `cards`, `reviews`, `auditLogs` | le back-office, par le canal de service (et le collectionneur pour **ses** séries privées) |
| Ce qu'un compte possède | `userSeries`, `items`, `favorites`, `batches`, `movements`, `inventories` | le collectionneur |
| Économie | `wallets`, `walletOps`, `scanDays`, `economyDays` | le module `economy/` seulement |
| Système | `migrations`, `settings` | le serveur, les publications du back-office |

### Trois choix qui structurent tout

1. **Le compte en tête de chaque index.** Toute ligne d'un collectionneur
   porte `userId`, et chaque index de ces collections commence par
   `userId` (parfois suivi de `categoryId`). Une requête ne parcourt que les
   lignes de son auteur, quel que soit le nombre de comptes.
2. **Des copies dénormalisées, tenues à jour.**
   - `items.card` est un **instantané** de la carte (nom, numéro, prix,
     rareté…) : la vue « Mes cartes » trie et filtre sur un index de `items`,
     sans jointure. Une retouche du catalogue le recopie (`syncItemSnapshots`).
   - `userSeries` recopie le nom, le code et la catégorie de la série
     (`seriesMirror`) : « Mes séries » se trie sur un seul index.
   - `cards.ownerId` et `cards.published` recopient la série : une
     recherche dans le catalogue se sert d'un index sans jointure.
3. **Des compteurs calculés à l'écriture.** Les compteurs d'une série pour
   un compte (`userSeries.stats` : cartes différentes, exemplaires,
   doublons, niveaux, valeur) sont recalculés **après chaque écriture**
   (`refreshUserSeriesStats`), pas à la lecture. Les tableaux de bord lisent
   donc des chiffres déjà prêts.

## Le front web

React 18, React Router 7, TanStack Query 5, Tailwind CSS 4, Vite 6,
lucide-react pour les icônes, polices par `@fontsource-variable`.

- **Une fonctionnalité, un dossier** : `client/src/features/<fonction>/`, avec
  ses pages, ses composants, ses règles et ses appels.
- **Un fichier par écran** : `client/src/app/pages.js` charge chaque page à la
  demande, puis les autres au repos.
- **L'état serveur** est dans TanStack Query. Toute écriture passe par
  `useWrite()` (`client/src/shared/query/useWrite.js`), qui réinvalide les vues
  dérivées.
- **L'état d'affichage** (filtres, tri, page) est dans l'URL
  (`useQueryState`) : un affichage se partage et survit au rafraîchissement.
- **L'apparence** est séparée des écrans : `client/src/templates/`
  (couleurs, polices, disposition par appareil). Aucun écran ne contient de
  couleur en dur.

Détail : [web.md](web.md), [backoffice/](backoffice/README.md),
[vitrine.md](vitrine.md).

## L'application mobile

Des modules (`mobile/app/src/`) assemblés en scripts classiques, servis tels quels.

- **Le noyau** `mobile/app/www/kb/kb.js` fait tout ce que les thèmes
  partagent : API, session, chargement des données, écritures, Réglages,
  écrans système (dans un Shadow DOM), sons, retour d'Android.
- **Sept thèmes** `mobile/app/www/themes/<id>/` : chacun une application
  complète (HTML, CSS, `app.js`), qui lit `window.KIBOTOS` et écrit par
  `window.KB`.
- **Capacitor 9** emballe `www/` dans une APK ; un plugin natif
  (`KbCameraPlugin.java`) apporte CameraX et ML Kit au lecteur de cartes.

Détail : [mobile.md](mobile.md).

## Les couches, et ce qui les garde

Une dépendance ne va que dans un sens. `npm run architecture`
(`.dependency-cruiser.cjs`) lit chaque import et échoue si l'un remonte le
courant ; `npm run check` le lance avec le reste.

| Application | Sens autorisé |
|---|---|
| Kibôtos, serveur | `index` → `bootstrap`, `app` → `modules` → `core` ; dans un module : `routes` → `services` → `domain` |
| Kibôtos, web | `app` → `features` → `shared` ; `vitrine` et `templates` à part |
| Back-office, serveur | `Backoffice.ts` → `modules` → `core` ; dans un module : `controllers` → `services` → `repositories` → `models` |
| Back-office, interface | routes → `modules` → `shared`, `core` |

| Règle | Pourquoi |
|---|---|
| `domaine-pur` · `regles-web-pures` | une règle métier se lit et se teste sans base ni écran |
| `services-sans-express` · `services-sans-routes` | un cas d'usage ne sait pas qui l'appelle |
| `socle-sans-metier` · `partage-sans-metier` | ce qui est commun ne dépend de personne |
| `joueurs-sans-back-office` · `kibotos-sans-back-office` | un back-office arrêté ou retiré ne change rien pour un joueur |
| `deux-applications` · `back-office-front-et-serveur` | elles ne se parlent que par HTTP : un seul écrivain par donnée |
| `vitrine-a-part` · `application-sans-vitrine` · `modeles-sans-ecrans` | chacune se charge et se change sans l'autre |
| `sans-cycle` · `import-introuvable` · `hors-dependances` | hygiène |

ESLint complète (`eslint.config.js`) : longueur et complexité des fonctions,
nombre de lignes d'un fichier, imbrication, code mort. Un fichier qui dépasse
se découpe ; on ne relève pas le plafond.

## Environnements

Cinq, chacun avec ses ports et sa base : `local`, `dev`, `test`, `recette`,
`prod`. Tout est dans **[environnements.md](environnements.md)**.

La base locale et la base en ligne **vivent séparément** depuis le
18 décembre 2026 : le téléphone écrit sur le serveur. Recopier l'une sur
l'autre écraserait des données.

## Arborescence

```
config/environments/   les cinq environnements (environnements.md)
server/src/            le serveur de Kibôtos (serveur.md)
  index.js · bootstrap/ · app/ · core/ · modules/<module>/{*.routes.js,services,domain}
server/test/           ses tests (tests.md)
client/                l'application web et la vitrine (Vite)
  index.html · vitrine.html   les deux pages
  src/app/             démarrage, routes, navigation
  src/features/        une fonctionnalité par dossier (web.md)
  src/shared/          briques sans métier
  src/templates/       modèles d'affichage (client/src/templates/README.md)
  src/vitrine/         vitrine (vitrine.md)
  test/                tests des règles du web et de la vitrine
backoffice/            le back-office (backoffice/README.md)
  server/ · front/     son serveur (TypeScript) et son interface (Angular)
mobile/
  app/src/             les sources de l'application mobile (mobile.md)
  app/www/             ce qu'elles donnent, versionné et servi tel quel
  app/android/         le projet Android de Capacitor, et le plugin caméra
  app/tools/           assembleur, icônes, serveur par défaut, bibliothèques
  designs/             les sept maquettes d'origine
e2e/                   parcours dans un vrai navigateur
scripts/               lanceurs, contrôles, sauvegarde, version, mise en ligne (exploitation.md)
  lib/                 ce que les scripts partagent
.github/workflows/     l'intégration continue
deploy/                PM2 et Nginx du serveur en ligne
public/images/         visuels du catalogue (un dossier par série)
storage/ · backups/ · logs/   visuels privés, sauvegardes, journaux (hors dépôt)
docs/                  cette documentation
```

## Dépendances

Le projet en a peu, toutes par npm (règle 4 : rien d'externe).

| Où | Dépendance | Pourquoi |
|---|---|---|
| serveur | `express` 4 | HTTP |
| serveur | `mongodb` 7 | le pilote officiel, sans ODM |
| serveur | `multer` 2 | les envois de fichiers (ZIP de visuels) |
| serveur | `adm-zip` | lire ces ZIP |
| outil | `pm2` 7 | faire tourner les serveurs en local |
| outil | `eslint` 9, `dependency-cruiser` | règles de code, frontières entre couches |
| outil | `playwright-core` | piloter le Chrome déjà installé, pour `npm run e2e` |
| web | `react` 18, `react-dom`, `react-router-dom` 7 | interface |
| web | `@tanstack/react-query` 5 | état serveur, cache, invalidation |
| web | `lucide-react` | icônes en SVG |
| web | `tailwindcss` 4, `@tailwindcss/vite`, `vite` 6, `@vitejs/plugin-react` | compilation et styles |
| web | `@fontsource-variable/inter`, `outfit`, `commissioner` | polices embarquées |
| mobile | `@capacitor/core`, `@capacitor/android` 9.2, `@capacitor/app` | l'APK |
| mobile | `tesseract.js` 7 et `@tesseract.js-data/eng`, copiés dans `www/vendor/` par `tools/vendor.mjs` | lecture des cartes dans un navigateur |
| maquettes et thèmes mobiles | `@fontsource…` (`mobile/package.json`) | les polices des sept thèmes, copiées dans `www/themes/<id>/fonts/` |
| Android | CameraX, ML Kit Text Recognition v2 | lecture des cartes dans l'APK |

Les sauvegardes, la sécurité (en-têtes, CSRF, limiteur), le hachage des mots
de passe (scrypt de Node) et les graphiques (SVG à la main) sont écrits sans
dépendance.

Une dépendance du web ou du mobile, ou une police, ajoutée ou mise à jour :
`npm run licences` (`npm run check` le réclame).
