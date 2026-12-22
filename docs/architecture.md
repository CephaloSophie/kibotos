# Architecture

Kibôtos est **un seul serveur Node.js** (Express) devant **une base MongoDB**,
qui sert **quatre interfaces** : l'application web des collectionneurs,
l'administration, la vitrine publique et l'application mobile. Il n'y a ni
microservice, ni file de messages, ni cache partagé : tout tient dans un
processus, et c'est voulu (« pas de complexité inutile », `CLAUDE.md`).

## Vue d'ensemble

```
 Navigateur ─────────┬─ /            vitrine (sans session) ou application web
                     ├─ /decouvrir   vitrine, toujours
                     └─ /mobile/     application mobile, dans un navigateur
 APK Android ─────────── /api/v1     même API, jeton Bearer, sans cookie
 Scripts (npm run …) ─── MongoDB directement (sauvegarde, admin, version)
                                 │
                 ┌───────────────▼────────────────┐
                 │  Express (server/src/app.js)    │
                 │  en-têtes → corps → session →   │
                 │  CSRF → périmètre → routes      │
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

- **Point d'entrée** : `server/src/index.js`. Il charge `.env`, se connecte à
  MongoDB, crée les index, fait une sauvegarde automatique, passe les
  migrations de données, puis écoute (`PORT`, 4000 par défaut).
- **Application** : `createApp()` dans `server/src/app.js`, sans effet de
  bord : les tests l'instancient sur un port libre.
- **API montée deux fois** : `/api` pour le web,
  `/api/v1` pour le mobile. Le mobile garde ce préfixe le
  jour où l'API web changera.
- **Une seconde écoute**, le canal de service (`service.js`,
  `127.0.0.1:4010`), que seul le back-office appelle.
- **Pas de transactions** (MongoDB standalone) : une écriture en plusieurs
  temps interrompue peut laisser un état partiel ; `POST /api/stats/recompute`
  remet les compteurs d'un compte à plat.
- **Une seule instance** : la session en cache, le limiteur de connexion et
  le cache des catégories vivent en mémoire du processus. Plusieurs instances
  demanderaient un stockage partagé.

Détail des modules : [serveur.md](serveur.md). Routes : [api.md](api.md).

## Les données

Une base MongoDB, 19 collections, rangées en cinq familles
([donnees.md](donnees.md)) :

| Famille | Collections | Écrites par |
|---|---|---|
| Comptes | `users`, `sessions` | inscription, back-office, connexion |
| Catalogue partagé | `categories`, `series`, `cards`, `reviews`, `auditLogs` | le back-office, par le canal de service (et le collectionneur pour **ses** séries privées) |
| Ce qu'un compte possède | `userSeries`, `items`, `favorites`, `batches`, `movements`, `inventories` | le collectionneur |
| Économie | `wallets`, `walletOps`, `scanDays`, `economyDays` | `server/src/economy/` seulement |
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

React 18, React Router 6, TanStack Query 5, Tailwind CSS 4, Vite 6,
lucide-react pour les icônes, polices par `@fontsource-variable`.

- **L'état serveur** est dans TanStack Query (`client/src/hooks.js`). Toute
  écriture passe par `useCollectionMutations()`, qui réinvalide les vues
  dérivées.
- **L'état d'affichage** (filtres, tri, page) est dans l'URL
  (`useQueryState`) : un affichage se partage et survit au rafraîchissement.
- **L'apparence** est séparée des écrans : `client/src/templates/`
  (couleurs, polices, disposition par appareil). Aucun écran ne contient de
  couleur en dur.

Détail : [web.md](web.md), [backoffice/](backoffice/README.md),
[vitrine.md](vitrine.md).

## L'application mobile

Sans étape de build : des scripts classiques servis tels quels.

- **Le noyau** `mobile/app/www/kb/kb.js` fait tout ce que les thèmes
  partagent : API, session, chargement des données, écritures, Réglages,
  écrans système (dans un Shadow DOM), sons, retour d'Android.
- **Sept thèmes** `mobile/app/www/themes/<id>/` : chacun une application
  complète (HTML, CSS, `app.js`), qui lit `window.KIBOTOS` et écrit par
  `window.KB`.
- **Capacitor 9** emballe `www/` dans une APK ; un plugin natif
  (`KbCameraPlugin.java`) apporte CameraX et ML Kit au lecteur de cartes.

Détail : [mobile.md](mobile.md).

## Environnements

| Environnement | Base | Adresse | Lancé par |
|---|---|---|---|
| Local, données réelles | `pokedex` (MongoDB Docker, port **27019**) | <http://127.0.0.1:4000> | `npm start` ou `npm run pm2:start` |
| Local, base d'essai | `pokedex_test` | <http://127.0.0.1:4100> | `MONGO_DB=pokedex_test PORT=4100 node server/src/index.js` ou `npm run pm2:test` |
| Tests automatiques | `kibotos_autotest_<pid>` (vidée à chaque fichier) | port libre | `npm test` |
| Développement du front | celle du serveur visé | <http://127.0.0.1:5173> (Vite, proxy vers 4000) | `npm run dev` |
| En ligne | `kibotos` (MongoDB du serveur) | <https://kibotos.cephalosophie.com> (Nginx → `127.0.0.1:4300`) | `npm run deploy` |

La base locale et la base en ligne **vivent séparément** depuis le
18 décembre 2026 : le téléphone écrit sur le serveur. Recopier l'une sur
l'autre écraserait des données.

## Arborescence

```
server/src/            le serveur (serveur.md)
  index.js             démarrage : .env, base, sauvegarde, migrations, écoute
  app.js               createApp() : middlewares, montage des routes, pages
  routes/              une route par domaine ; routes/service/ pour le back-office
  service.js           le canal de service ; economy/ : portefeuilles, scans, boutique
  auth/                mots de passe, sessions, rôles, middlewares
  *.js                 règles partagées : accès, compteurs, écritures, import…
server/test/           tests d'API, node --test (tests.md)
client/                le front web (Vite)
  index.html · vitrine.html   les deux pages
  src/                 application web (web.md)
  src/vitrine/         vitrine (vitrine.md)
  src/templates/       modèles d'affichage (client/src/templates/README.md)
backoffice/            le back-office (backoffice/README.md)
  server/ · front/     son serveur (TypeScript) et son interface (Angular)
mobile/
  app/www/             l'application mobile servie telle quelle (mobile.md)
  app/android/         le projet Android de Capacitor, et le plugin caméra
  app/tools/           générateurs : couvertures, icônes, serveur par défaut, bibliothèques
  designs/             les sept maquettes d'origine
scripts/               lanceur, sauvegarde, version, mise en ligne, administrateur (exploitation.md)
deploy/                PM2 et Nginx du serveur en ligne
public/images/         visuels du catalogue (un dossier par série)
storage/               visuels des séries privées (hors dépôt)
backups/               sauvegardes (hors dépôt)
docs/                  cette documentation
```

## Dépendances

Le projet en a peu, toutes par npm (règle 4 : rien d'externe).

| Où | Dépendance | Pourquoi |
|---|---|---|
| serveur | `express` 4 | HTTP |
| serveur | `mongodb` 6 | le pilote officiel, sans ODM |
| serveur | `multer` 2 | les envois de fichiers (ZIP de visuels) |
| serveur | `adm-zip` | lire ces ZIP |
| outil | `pm2` 7 | faire tourner le serveur en local |
| web | `react` 18, `react-dom`, `react-router-dom` 6 | interface |
| web | `@tanstack/react-query` 5 | état serveur, cache, invalidation |
| web | `lucide-react` | icônes en SVG |
| web | `tailwindcss` 4, `@tailwindcss/vite`, `vite` 6, `@vitejs/plugin-react` | compilation et styles |
| web | `@fontsource-variable/inter`, `outfit`, `eb-garamond` | polices embarquées |
| mobile | `@capacitor/core`, `@capacitor/android` 9.2, `@capacitor/app` | l'APK |
| mobile | `tesseract.js` 7 et `@tesseract.js-data/eng`, copiés dans `www/vendor/` par `tools/vendor.mjs` | lecture des cartes dans un navigateur |
| maquettes et thèmes mobiles | `@fontsource…` (`mobile/package.json`) | les polices des sept thèmes, copiées dans `www/themes/<id>/fonts/` |
| Android | CameraX, ML Kit Text Recognition v2 | lecture des cartes dans l'APK |

Les sauvegardes, la sécurité (en-têtes, CSRF, limiteur), le hachage des mots
de passe (scrypt de Node) et les graphiques (SVG à la main) sont écrits sans
dépendance.
