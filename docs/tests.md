# Tests et qualité

## Avant de proposer du code

```sh
npm run check       # tout ce qui doit être vrai : 16 étapes, moins d'une minute
npm run e2e         # si un écran a changé : les parcours, dans un vrai Chrome
```

`npm run check` lance en parallèle les tests, les compilations et les contrôles
ci-dessous, et n'écrit **rien** dans le projet : les compilations vont dans un
dossier temporaire, les tests sur des bases jetables. L'intégration continue
(`.github/workflows/ci.yml`) lance ces deux mêmes commandes à chaque demande de
fusion et à chaque arrivée sur `main`.

| Étape | Ce qu'elle contrôle | Seule |
|---|---|---|
| `api` | le serveur de Kibôtos | `npm test` |
| `backoffice` | le serveur du back-office, face à un vrai Kibôtos | `npm run backoffice:test` |
| `web` | les règles du web et de la vitrine | `npm --prefix client test` |
| `navigation` | le menu, la recherche et la lecture d'erreurs du back-office | `npm --prefix backoffice/front test` |
| `build-web` · `build-backoffice` | les deux interfaces compilent | `npm run build` · `npm run backoffice:build` |
| `types-serveur` · `types-front` | les types du back-office | `npm run check -- types-front` |
| `lint` | erreurs, code mort, taille et complexité (`eslint.config.js`) | `npm run lint` |
| `architecture` | les frontières entre couches ([architecture.md](architecture.md#les-couches-et-ce-qui-les-garde)) | `npm run architecture` |
| `docs` | chaque fichier cité par la documentation existe | `npm run docs:check` |
| `contraste-studio` · `contraste-atelier` | les couleurs des modèles d'affichage | `node client/src/templates/check-contrast.mjs studio` |
| `licences` | `/licences` et la liste du mobile disent les dépendances distribuées telles qu'elles sont ([juridique.md](juridique.md), sujet 10) | `npm run licences:check` |
| `version` | la version est la même partout | `npm run version:check` |

`npm run check -- lint api` ne lance que ces étapes ; `-- --rapide` laisse de
côté ce qui compile ou demande MongoDB.

## Quel test pour quoi

| Vous changez… | Écrivez |
|---|---|
| une règle (`domain/`) | un test sans base ni écran : `server/test/domain.test.js`, `client/test/`, `backoffice/front/test/` |
| une route, un droit, une écriture | un test d'API dans `server/test/` ou `backoffice/server/test/`, refus compris |
| un parcours entier | un scénario dans `e2e/`, rarement : c'est le plus lent |

## Les bases jetables

- `npm test` lance **trois** lanceurs à la fois ; chacun a sa base,
  `kibotos_autotest_<pid du lanceur>`, partagée par ses fichiers, qui passent
  un par un et la **vident** au début et à la fin. L'exécution suivante
  supprime celles des exécutions terminées. Jamais la base réelle, ni
  `pokedex_test`.
- Pourquoi vider plutôt que recréer : chaque base ouvre environ 170 fichiers
  dans MongoDB, qui ne les referme qu'une minute après sa suppression ;
  MongoDB s'est arrêté net deux fois (« too many open files »,
  18 décembre 2026).
- Visuels : un dossier temporaire pour `storage/` ; les visuels écrits dans
  `public/images/s/` sont retirés à la fin.
- MongoDB doit tourner (port 27019 en local).

## Les tests du serveur de Kibôtos

| Fichier | Tests | Ce qu'il vérifie |
|---|---|---|
| `domain.test.js` | 19 | les règles pures, sur les exemples de l'architecte : niveaux, valeur, pochettes transparentes, classeur, part en classeur, format d'import |
| `collection.test.js` | 17 | compteurs (25 exemplaires en double sur 4 cartes), lots et leur annulation, écritures simultanées, échanges et sorties rendus à l'identique, pointage, import refusé en bloc, export au prix source |
| `api.test.js` | 36 | authentification, rôles, circuit de validation d'une série, catégories, séries privées et isolement, santé |
| `economy.test.js` | 20 | rien ne change sans publication ; publication refusée en bloc ; diamants une fois par jour ; achats simultanés, `opId` rejoué, opération interrompue reprise ; capacité des classeurs ; scans |
| `goals.test.js` | 20 | objectifs d'une série : règles et refus, avancement par objectif et par niveau, tirages des exemplaires (saisis dans un lot, cédés, perdus, rendus), compteurs de la section 5 inchangés, classeur, pages complètes et manquantes d'un objectif, canal du back-office, migration (une fois, sans écraser) |
| `delete-account.test.js` | 5 | supprimer son compte : mot de passe et identifiant exigés, tout ce qui est à lui part (visuels et sauvegardes compris), rien de ce qui est aux autres, journal anonymisé, suppression interrompue reprise |
| `backup.test.js` | 9 | copie complète du jour (une par jour, rotation, signalée quand elle manque), restauration dans une base neuve seulement, vérification qui ne laisse rien, plafond de place des visuels privés |
| `booster.test.js` | 11 | booster d'une série : lot refusé avant écriture, série par série ; correction de ligne ; couvertures de chaque classeur |
| `integrity.test.js` | 10 | ce que MongoDB refuse d'écrire (quantité sans ses exemplaires, donnée à personne, portefeuille négatif) ; les règles posées une fois, et le serveur qui ouvre sans le droit de les poser ; ce que `data:check` montre |
| `query-plans.test.js` | 1 | chaque page, tri et filtre d'un collectionneur : aucune requête ne lit une collection entière |
| `mobile.test.js` | 8 | jeton sans CSRF, deck d'un seul tenant, 404 sur la série privée d'un autre, liens signés, CORS de l'application native, `/mobile/` sans cache, caméra et moteur à `/mobile/` seulement, administration fermée au mobile |
| `binder-quota.test.js` | 7 | limite de classeurs : hausse refusée sans écriture, baisse toujours permise, limite propre journalisée, import sans classeur libre |
| `identifiers.test.js` | 6 | identifiant `DLR-fr-007/103` : forme, import, deck, visibilité, changement de code, rattrapage unique |
| `environment.test.js` | 6 | les cinq environnements : ports et bases distincts, ordre des sources, base refusée si ce n'est pas la bonne |
| `vitrine.test.js` | 6 | `/` selon la session, `Vary: Cookie`, `/decouvrir`, pages HTML sans cache |
| `categories-accueil.test.js` | 5 | migration des catégories (une seule fois), éditeur journalisé, classeur de l'accueil |
| `classeurs-favoris.test.js` | 4 | cœur par classeur : liste sans doublon, refus, filtre, isolement des comptes, export |
| `binder-themes.test.js` | 3 | les trois listes de couvertures concordent (serveur, web, mobile) ; contraste de chacune |
| `version.test.js` | 2 | la version est la même partout |
| `migrate-boosters.test.js` | 1 | la migration des boosters ne passe qu'une fois |

Ceux du back-office : [backoffice/contribuer.md](backoffice/contribuer.md#vérifier).

## Les parcours dans un navigateur

`npm run e2e` compile les deux interfaces dans un dossier temporaire, démarre
de vrais serveurs sur des bases jetables et pilote le Chrome installé
(`playwright-core` : aucun navigateur n'est téléchargé).

| Fichier | Parcours |
|---|---|
| `e2e/kibotos.test.mjs` | un visiteur feuillette la vitrine ; sur ordinateur et sur téléphone, un collectionneur crée son compte, ajoute une carte et sa reverse, les retrouve dans son classeur et choisit un objectif ; 60 classeurs vus d'un coup et rangés ensemble ; le carnet d'échange ; une page qui tourne sans jamais laisser de blanc |
| `e2e/web-legibility.test.mjs` | les 18 écrans du web, sur ordinateur, téléphone debout et couché, tablette, dans les deux modèles et les deux modes : taille et contraste des textes, mots coupés ou recouverts, cibles, débordement |
| `e2e/mobile.test.mjs` | **chacun des sept thèmes** : chaque écran sans erreur ni débordement, la bibliothèque, un lot au clavier avec une reverse, l'accord avant la caméra, une carte lue (faux greffon natif, `support/phone.mjs`), la reverse manquante trouvée et le retour au classeur |
| `e2e/mobile-binder.test.mjs` | **sept thèmes** : le grand classeur, deux pages couché, une debout, l'icône qui passe de l'un à l'autre, la feuille au doigt, une carte en main, les filtres, ranger à la main |
| `e2e/mobile-trade.test.mjs` | **sept thèmes** : vérifier une carte sans rien ajouter, le carnet, un échange noté puis annulable, le carnet sans réseau, tout effacé à la déconnexion |
| `e2e/mobile-wall.test.mjs` | **sept thèmes**, 82 classeurs : le rayon court, le mur, la recherche, en ranger plusieurs d'un coup |
| `e2e/vitrine.test.mjs` | la vitrine : feuilleter au clavier, au bouton, par un intercalaire, à la souris et au doigt ; sortir une carte, finir la page à trous, voir les sept thèmes, coucher le téléphone ; aucune animation chargée à l'ouverture |
| `e2e/vitrine-legibility.test.mjs` | ses 16 pages, en deux langues, dans cinq formats d'écran : rien de coupé, aucun texte sous 11 px, des cibles assez larges |
| `e2e/mobile-legibility.test.mjs` | **sept thèmes**, quatre formats d'écran : textes d'au moins 11 px, cibles d'au moins 40 px, contrastes lus sur l'image, titres entiers, rien de coupé ni d'enterré sous une commande (`support/legibility.mjs`) |
| `e2e/backoffice.test.mjs` | un membre de l'équipe se connecte, ouvre chaque page du menu, trouve une page au clavier, et règle les objectifs d'une série |

Un parcours échoue aussi si la page lève une erreur JavaScript.
Les fichiers passent en même temps, chacun par son lanceur : la base jetable
porte le numéro du lanceur, et partagée, l'un la viderait pendant que l'autre
s'en sert. Les sept thèmes passent trois à la fois, chacun avec son compte.

## Écrire un test

Outils de `server/test/helpers.js` :

| Outil | Rôle |
|---|---|
| `startServer()` | vide la base, crée les index et la catégorie par défaut, lance `createApp()` sur un port libre ; rend `{ base, category, created, client(), makeUser(), stop() }` |
| `app.makeUser(nom, rôle?, motDePasse?)` | crée un compte (rôle `user` par défaut) **déjà connecté** : `{ user, client, password }` |
| `Client` | client HTTP qui garde son cookie (ou un jeton) : `get`, `post`, `patch`, `del`, `login` ; chaque réponse est `{ status, data, headers, text }` (`data` : le JSON lu, ou le texte) |
| `app.created.series` | y pousser l'identifiant d'une série du catalogue créée par le test : ses visuels publics seront effacés |
| `col` | accès direct aux collections, pour préparer ou vérifier un état |
| `PNG` | une image de 1 × 1 pixel en base64 |

Modèle :

```js
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.js';

let app;
let alice;

before(async () => {
  app = await startServer();
  alice = await app.makeUser('alice');
});
after(() => app.stop());

describe('ma fonction', () => {
  it('fait ce qu\'on attend', async () => {
    const res = await alice.client.get('/api/series/binders');
    assert.equal(res.status, 200);
  });
  it('refuse ce qu\'il faut refuser', async () => {
    // Le cas refusé compte autant que le cas accepté.
  });
});
```

Règles :

- Noms de `describe` et `it` **en français**, qui disent la règle vérifiée.
- Pour une règle de droits, tester **le refus** (autre compte, rôle
  inférieur, mobile) autant que l'accès.
- Pour une écriture refusée, vérifier qu'**aucune donnée n'a changé** (la
  règle « refusé avant toute écriture »).
- Ne jamais pointer un test vers `pokedex` ou `pokedex_test`.

## Ce qui n'est pas couvert

| Sujet | Où en est-on |
|---|---|
| **L'allure de l'application mobile** | les parcours vérifient ce qu'elle fait dans les sept thèmes, pas si c'est beau ni lisible ; à regarder à chaque changement d'écran |
| L'APK, la caméra, ML Kit | seulement sur un vrai téléphone (`mobile/LECTEUR.md`) |
| Les écrans un par un, dans chaque modèle et chaque thème | les parcours n'en ouvrent qu'une partie, dans Chrome seulement |
| `npm run deploy` | jamais essayé automatiquement contre un vrai serveur |
| Tourner un vrai téléphone, rotation verrouillée | `KbPosePlugin` n'est pas testé : seulement sur un vrai téléphone |
| La charge | mesurée une fois, à la main ([backoffice/architecture.md](backoffice/architecture.md#charge)) |
| Google Play, App Store, AdMob | tests de clés simulés : aucun vrai compte |

## Vérifier à la main

Dans l'environnement **`test`** seulement :

```sh
KIBOTOS_ENV=test npm start          # http://127.0.0.1:4100
KIBOTOS_ENV=test npm run backoffice # http://127.0.0.1:4150
```

puis `/boutique`, `/mobile/`, `/decouvrir`. Pour la remplir d'une copie de
votre collection : `npm run env:clone -- --to test`
([environnements.md](environnements.md#remplir-une-base-de-travail)).
