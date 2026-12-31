# Tests et qualité

## Lancer

```sh
npm test
```

`node --test --test-concurrency=1 'server/test/*.test.js'` : les fichiers
passent **un par un**. MongoDB doit tourner (port 27019 en local).

- Base **jetable** : `kibotos_autotest_<pid du lanceur>`, partagée par les
  fichiers d'une exécution et **vidée** par chacun au début et à la fin.
  L'exécution suivante supprime celles des exécutions terminées. Jamais la
  base réelle, jamais `pokedex_test`.
- Pourquoi une seule base, vidée plutôt que recréée : chaque base ouvre
  environ 170 fichiers dans MongoDB, qui ne les referme qu'une minute après
  sa suppression ; MongoDB s'est arrêté net deux fois (« too many open
  files », 18 décembre 2026).
- Visuels : un dossier temporaire pour `storage/` ; les visuels écrits dans
  `public/images/s/` sont retirés à la fin.

Au 30 décembre 2026 : **124 tests**, tous réussis (2.5.0).

## Les fichiers

| Fichier | Tests | Ce qu'il vérifie |
|---|---|---|
| `api.test.js` | 36 | authentification, rôles, circuit de validation d'une série, catégories, séries privées et isolement, santé |
| `goals.test.js` | 12 | objectifs d'une série : règles et refus, avancement par objectif et par niveau, tirages des exemplaires, compteurs de la section 5 inchangés, classeur et manquantes d'un objectif, administration, migration de la 2.5.0 (une fois, sans écraser) |
| `booster.test.js` | 11 | booster d'une série : lot refusé avant écriture, série par série ; correction de ligne ; couvertures de chaque classeur |
| `mobile.test.js` | 8 | jeton sans CSRF, deck d'un seul tenant (dont `Σ levels.owned = ownedQty`), 404 sur la série privée d'un autre, liens signés, CORS de l'application native, `/mobile/` sans cache, caméra et moteur à `/mobile/` seulement, administration fermée au mobile |
| `binder-quota.test.js` | 7 | limite de classeurs : 3 par défaut, hausse refusée sans écriture, baisse toujours permise, limite propre journalisée, défaut réglable, import sans classeur libre |
| `identifiers.test.js` | 6 | identifiant `DLR-fr-007/103` : forme, posé à l'import, dans le deck, retrouvé seulement par qui voit la carte, suit les changements de code, rattrapage unique |
| `vitrine.test.js` | 6 | `/` selon la session, `Vary: Cookie`, `/decouvrir`, pages HTML sans cache |
| `categories-accueil.test.js` | 5 | migration `categories-2.2.0` (une seule fois), éditeur journalisé, classeur de l'accueil : série suivie seulement, un par collection, retiré quand on ne suit plus |
| `classeurs-favoris.test.js` | 4 | cœur par classeur : liste sans doublon, refus, filtre, isolement des comptes, export |
| `binder-themes.test.js` | 3 | les trois listes de couvertures concordent (serveur, web, mobile) ; contraste de chacune |
| `version.test.js` | 2 | la version est la même partout |
| `migrate-boosters.test.js` | 1 | la migration des boosters ne passe qu'une fois |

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

Ce qui suit n'a **aucun test automatique** dans le dépôt. `CLAUDE.md` dit
de certains points qu'ils sont « vérifiés par les tests » (§ 5, 6, 9) ou
« par `binder-ui` » : ces tests ne sont pas dans `server/test/`, et
`binder-ui` n'existe nulle part dans le dépôt. Ce sont les premiers tests à
écrire avant de restructurer ces parties.

| Sujet | Ce qu'il faudrait vérifier |
|---|---|
| Compteurs (`buildStats`) | `ownedQty = singles + duplicatedCopies`, `ownedDistinct = singles + duplicatedCards`, l'exemple de `CLAUDE.md` § 5 (25 exemplaires en double sur 4 cartes) |
| Pochettes transparentes (`seeThroughPosition`) | les cinq exemples de `CLAUDE.md` § 9 |
| Classeur | double page (page 1 seule, dos final), `find`, `seek`, `pageMap`, `pageStats` |
| Mouvements | échange, don, vente (0,10 € par défaut), perte, et l'annulation qui remet l'état d'avant |
| Inventaire | pointage, clôture alignée (pertes) ou non, anomalies |
| Lots | annuler une ligne, annuler un lot |
| Import de collection | refus en bloc sans `format`, `merge` et `replace` |
| Valeur | `priceEur = basePriceEur × 1,6` à l'import ; export au prix source |
| Front web, administration, vitrine, mobile | aucun test d'interface automatique ; les vérifications ont été faites à la main ou par Chrome sans écran, au fil des versions |

## Autres contrôles

| Commande | Contrôle |
|---|---|
| `node client/src/templates/check-contrast.mjs <modèle>` | contraste des couleurs d'un modèle d'affichage (`studio`, `atelier`) |
| `npm run version:check` | la version est la même partout |
| `npm --prefix client run build` | le front compile (pas de linter ni de vérification de types dans le projet) |

## Vérifier à la main

Sur la **base de test** seulement :

```sh
MONGO_DB=pokedex_test PORT=4100 node server/src/index.js
```

puis <http://127.0.0.1:4100> (web), `/admin`, `/mobile/`, `/decouvrir`.
Pour le front en rechargement à chaud contre cette base :
`VITE_API_PORT=4100 npm --prefix client run dev`.
