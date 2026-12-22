# Faire évoluer Kibôtos

Recettes pour ajouter une fonction, et pièges à connaître avant de
restructurer. À lire avec `CLAUDE.md` (règles, vocabulaire, décisions).

## Avant de commencer

1. Lire `CLAUDE.md` en entier, puis le document de ce dossier qui concerne
   la partie touchée.
2. Vérifier que la demande ne contredit pas une **décision** de
   l'architecte (`OBJECTIF.md`, « Décisions »). Si elle paraît excessive ou
   contraire à une précédente, le dire et demander.
3. Travailler sur la **base de test** (`MONGO_DB=pokedex_test PORT=4100`) ;
   `npm run backup` avant toute écriture sur une vraie base.
4. Ne rien supprimer des collections d'un collectionneur sans l'accord
   explicite de l'architecte dans le message courant.

## Une route d'API

1. Choisir le fichier de `server/src/routes/` du domaine (ou en créer un,
   et le monter dans `apiRouter`, `app.js`). Une route montée là est
   **servie deux fois** : `/api` et `/api/v1` (mobile).
2. Envelopper le gestionnaire dans `asyncRoute()`.
3. Lire le compte et la catégorie dans `req.scope` ; **filtrer chaque
   requête par `userId`** ; passer chaque identifiant reçu par `oid()`.
4. Une série ou une carte se charge par `loadVisibleSeries()` /
   `visibleCardsFilter()` (`access.js`) : invisible = 404.
5. Valider l'entrée et refuser par `HttpError(400, 'message en français')`
   **avant toute écriture**.
6. Changer des exemplaires **seulement** par `addCopies()` /
   `removeCopies()` (`collection-write.js`), puis recalculer les compteurs
   (`refreshUserSeriesStats`).
7. Une liste paginée répond `{ data, meta: pageMeta(...) }`.
8. Une écriture de l'administration appelle `audit()`.
9. Si un nouvel index est nécessaire : l'ajouter dans `ensureIndexes()`
   (`db.js`), **`userId` en tête** pour une collection d'un collectionneur.
10. Écrire le test (accès **et** refus) dans `server/test/`, puis
    compléter [api.md](api.md).

## Un écran web

1. La page dans `client/src/pages/`, la route dans `App.jsx`.
2. Si c'est une destination : une entrée dans `NAV_GROUPS`
   (`components/Layout.jsx`) ; sinon un lien depuis la page qui l'abrite
   (règle des menus allégés, `CLAUDE.md` § 14). Penser aux onglets du
   téléphone (`MOBILE_TABS`) et à la feuille « Plus ».
3. Les appels dans `api.js`, les lectures en hook dans `hooks.js` avec une
   clé de cache, les écritures dans `useCollectionMutations()` (qui
   invalide les vues dérivées). Si la nouvelle donnée dépend de la
   collection, ajouter sa clé à `useRefreshCollection()`.
4. Filtres, tri et page dans l'URL (`useQueryState`).
5. Composants de `components/ui.jsx` ; **aucune couleur en dur** :
   variables des modèles d'affichage.
6. Vérifier sur téléphone, tablette et ordinateur, dans les deux modèles
   (Studio, Atelier) et les deux thèmes (clair, sombre).
7. Mettre à jour la page **Fonctionnalités** (`pages/Features.jsx`).

## L'administration

Voir [administration.md](administration.md#ajouter-une-fonction-à-ladministration).

## L'application mobile

1. **D'abord le noyau.** Ce qui peut s'écrire une fois (une donnée, une
   écriture, une feuille, un écran système) va dans `www/kb/kb.js` : une
   donnée dans `chargerDonnees()` (donc `window.KIBOTOS`), une action dans
   `window.KB`, un écran dans le Shadow DOM, un raccourci dans les codes
   `data-kb` (fonction `aller()`).
2. **Puis les sept thèmes.** Ce qui se voit s'écrit **sept fois**, une par
   `www/themes/<id>/app.js`, chacun dans son style (`mobile/designs/BRIEF.md`).
   C'est le coût du choix des sept thèmes (`OBJECTIF.md`, Q8).
3. Scripts **classiques** : pas de `import`, pas de JSX, rien n'est
   compilé. Le noyau, le lecteur et cinq thèmes s'écrivent en `var` et
   `function` ; Électrique et Feu en `const` et fonctions fléchées. Garder le
   style du fichier qu'on modifie.
4. Une donnée qui vient du serveur passe par `/api/v1` ; si elle manque,
   ajouter un champ à une réponse existante (le deck, par exemple) plutôt
   qu'un appel de plus au démarrage.
5. Vérifier dans un navigateur (`/mobile/`), dans les sept thèmes, à 360 et
   412 px de large, puis dans l'APK si la fonction touche au natif (caméra,
   retour, barres du système).
6. Respecter les règles de lisibilité ([mobile.md](mobile.md#règles-de-lisibilité-220)).

## Une migration de données

Quand une donnée existante doit changer de forme.

1. Un module `server/src/migrate-<sujet>.js` qui exporte une fonction
   **idempotente** : elle se reconnaît à ses données, ou pose une marque
   dans `migrations` (`{ _id: '<sujet>-<version>', at }`) et ne repasse
   jamais (modèle : `migrate-boosters.js`).
2. L'appeler dans `server/src/index.js`, **après** `autoBackup()`, avec
   les autres.
3. Ne jamais supprimer de données de collection dans une migration sans
   l'accord de l'architecte.
4. Un test qui la passe deux fois et vérifie que la seconde ne change rien
   (modèle : `migrate-boosters.test.js`).
5. Elle passera d'elle-même en ligne au prochain `npm run deploy`, sur une
   base **différente** de la locale : ne rien supposer de ses données.
6. La reporter dans [donnees.md](donnees.md#migrations-de-données).

## Un champ ou une collection

- **Champ d'un collectionneur** : `userId` en tête de chaque index, et
  vérifier qu'aucune route ne le lit sans filtrer par compte.
- **Champ d'une carte affiché dans « Mes cartes »** : l'ajouter aussi à
  l'instantané `cardSnapshot()` (`lib.js`), sinon il manquera dans `items`
  jusqu'à la prochaine retouche de la carte.
- **Champ d'une série utile au tri de « Mes séries »** : l'ajouter au
  miroir `seriesMirror()` (`user-stats.js`).
- **Nouvelle collection** : dans `col` et `ensureIndexes()` (`db.js`), dans
  [donnees.md](donnees.md), et dans la liste de la règle 1 de `CLAUDE.md`
  si elle contient des données d'un collectionneur. Penser à la
  **sauvegarde** : `backup:full` la prend, la sauvegarde par compte non.

## Une couverture de classeur

1. La clé et ses couleurs dans `client/src/binderThemes.js`.
2. La clé dans `BINDER_THEMES` (`server/src/lib.js`).
3. `node mobile/app/tools/couvertures.mjs` (copie du mobile).
4. `npm test` : `binder-themes.test.js` vérifie que les trois listes
   concordent et que le contraste tient.

## Un modèle d'affichage

Dupliquer `client/src/templates/studio/` : procédure complète dans
`client/src/templates/README.md`. Puis
`node client/src/templates/check-contrast.mjs <modèle>`.

## Une catégorie ou une série au catalogue

Ce sont des **données**, pas du code : par l'administration (`/admin`), ou
par l'API d'administration. Les visuels d'une série viennent d'une source
dont la licence le permet (`docs/juridique.md`) ; PokéCardex est exclu.

## Restructurer sans rien casser

Ce qui casse le plus facilement, et pourquoi :

| Si vous touchez à… | Pensez à… |
|---|---|
| la forme d'une réponse d'API | elle sert **trois clients** : web, administration, mobile (`/api/v1`, scripts sans build : aucune erreur à la compilation) ; et le mobile installé sur un téléphone ne se met pas à jour avec le serveur. Ajouter un champ plutôt qu'en renommer un |
| une carte du catalogue | `items.card` (instantané), `cards.identifier`, les compteurs : passer par `refreshSeriesCatalog()` |
| `items.copies` | `quantity`, `firstAcquiredAt`, `lastAcquiredAt` se recalculent par `recompute()` ; ne pas les écrire à la main |
| les compteurs | les égalités de `CLAUDE.md` § 5 ; le vocabulaire est **non négociable** (`duplicatedCopies` ≠ `extraCopies`) |
| les niveaux | rien n'est stocké par exemplaire : tout se déduit de `quantity`, et c'est ce qui rend les anciennes saisies compatibles |
| les prix | `priceEur` calcule tout, `basePriceEur` ne sert qu'à l'export et à la fiche |
| les index | un tri de « Mes cartes » sans son index parcourt toute la collection ; l'ordre des champs compte |
| `binderThemes.js` | le bloc généré de `kb.js` et `BINDER_THEMES` du serveur |
| la version | `npm run version:set`, jamais à la main |
| le nom du dossier `pokemon` | le volume Docker `pokemon_pokedex-mongo-data` porte ce nom : `CLAUDE.md` § 3 avant tout renommage |
| les noms `pokedex` (base, paquet, conteneur) | même chose : une base renommée est une base vide |
| `/` et `/decouvrir` | `Vary: Cookie` ; l'application ne renvoie jamais vers `/` |
| un agrégat lent | le mettre dans `cached(userKey(userId, …))` (`cache.js`) ; toute écriture qui le change doit vider le cache du compte (`invalidateStats`) |
| un cache en mémoire | Kibôtos tourne en une seule instance ; un cache ajouté doit savoir se vider quand la donnée change |

## Avant de rendre

- [ ] `npm test` passe (et un test nouveau couvre la fonction).
- [ ] `npm --prefix client run build` passe.
- [ ] Essayé sur la base de test, sur téléphone et sur ordinateur.
- [ ] Version montée si la fonction est livrée (`npm run version:set`),
      entrée dans `CHANGELOG.md`.
- [ ] Page **Fonctionnalités** (`client/src/pages/Features.jsx`) à jour.
- [ ] `CLAUDE.md` à jour (section concernée, et « Historique des besoins »
      pour une demande nouvelle), puis
      `sed 's/Claude/Codex/g' CLAUDE.md > AGENTS.md`.
- [ ] Ce dossier `docs/` à jour.
- [ ] `docs/juridique.md` si la fonction touche aux visuels, aux données
      personnelles, à Google Play ou aux paiements.
- [ ] Un message de commit **proposé**, en anglais, sans guillemets
      doubles ; commit, push et mise en ligne laissés à l'architecte.

## Conventions

- Modules ES, pas de TypeScript ; scripts classiques pour le mobile.
- Français pour l'interface, les messages d'erreur, les commentaires et
  les documents.
- Commentaires **seulement pour un pourquoi** qui ne se lit pas dans le code.
- Aucune ressource externe (CDN, police, image) : tout par npm ou copié
  dans le dépôt.
- Noms du code métier en français quand ils viennent de l'architecte
  (`runs` = fois, `accueil`, `covers`) ; les noms techniques peuvent rester
  en anglais, comme dans le code existant.
