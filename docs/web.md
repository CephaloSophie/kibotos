# L'application web

L'espace des collectionneurs, à `/` une fois connecté. Code :
`client/index.html` → `client/src/app/main.jsx`.

**Pile** : React 18, React Router 7, TanStack Query 5, Tailwind CSS 4
(par `@tailwindcss/vite`), Vite 6, icônes `lucide-react`, polices
`@fontsource-variable` (Inter, Outfit ; Commissioner pour la vitrine). Modules ES, JSX, sans
TypeScript.

## Lancer

| Commande | Effet |
|---|---|
| `npm run dev` | l'environnement `dev` : API sur 4200 et Vite sur <http://127.0.0.1:5173>, en rechargement à chaud ; Vite relaie `/api`, `/images`, `/media` vers le serveur (`VITE_API_PORT`) |
| `npm --prefix client test` | les règles du web et de la vitrine, sans navigateur |
| `npm --prefix client run build` | compile les deux pages (`index`, `vitrine`) dans `client/dist/` |
| `npm start` | recompile si besoin et sert tout sur 4000 |

En développement, Vite sert l'application à `/` **quelle que soit la
session** : la vitrine se voit sur `/decouvrir`
(plugin `kibotos-vitrine-fallback` de `vite.config.js`). La version affichée vient de
`__KIBOTOS_VERSION__`, posée par Vite depuis le `package.json` racine.

## Rangement

```
client/src/
  app/              main.jsx, App.jsx (session et routes), queryClient.js, version.js
    layout/         navigation : barre latérale, rail, onglets, feuille « Plus »
  features/<fonction>/
    pages/          un écran par fichier
    components/     un composant par fichier, export nommé
    domain/         les règles, pures : ni React, ni appel ; testées dans client/test/
    hooks/          l'état d'un écran quand il dépasse le composant
    <x>Api.js       les adresses appelées
    <x>Queries.js   lire (TanStack Query) · <x>Mutations.js   écrire
  shared/           api, charts, files, format, hooks, query, ui : aucun métier
  templates/        ce qui se voit : modèles d'affichage
  vitrine/          la vitrine, une application à part (vitrine.md)
```

`app` assemble les fonctionnalités, `shared` n'en connaît aucune :
`npm run architecture` le vérifie
([architecture.md](architecture.md#les-couches-et-ce-qui-les-garde)).

| Fonctionnalité | Ce qu'elle couvre |
|---|---|
| `account` | session (`AuthProvider`), « Mon compte », premier choix des collections |
| `batches` | fenêtre d'ajout, lots, historique |
| `binders` | le classeur, ses couvertures, le régler et le ranger comme le vrai, recharger un fichier |
| `board` | tableaux de bord : un seul composant `<Board>` pour la collection, une série, une liste |
| `cards` | vignette, grille, visuel en grand, dos d'une carte |
| `categories` | sélecteur et choix des collections |
| `collection` | « Mes cartes », doublons, fiche d'une carte, vérifier une carte, saisie en texte |
| `economy` | boutique, diamants du jour |
| `favorites` · `inventory` · `movements` | listes de favoris ; pointages ; échanges et sorties |
| `imports` · `guide` | importer et sauvegarder ; la page Fonctionnalités |
| `series` | « Mes séries », catalogue, fiche et réglages d'une série |
| `tradebook` | le carnet d'échange : ce qu'on cherche, ce qu'on peut échanger |

## Démarrage et routes

`app/main.jsx` : `QueryClient` (pas de rechargement au retour sur la fenêtre,
un seul nouvel essai sauf sur une erreur 4xx, `staleTime` 5 s), puis
`BrowserRouter` > `TemplateProvider` > `ToastProvider` > `AuthProvider` >
`App`. `UnhandledRefusals` montre à l'utilisateur un refus du serveur
qu'aucun écran n'a traité.

`app/App.jsx` :

1. session en cours de lecture → `Spinner` ;
2. pas de session → `RedirectToShowcase` : renvoie vers
   `/decouvrir?suite=<page>#entrer` (jamais vers `/`, voir
   [vitrine.md](vitrine.md)) ;
3. aucune collection choisie (`categoryIds` vide) → `Welcome` ;
4. sinon `Layout` et les routes :

| Route | Page | Rôle |
|---|---|---|
| `/` | `Dashboard` | tableau de bord de la collection (`<Board>`) |
| `/mes-series` | `MySeries` | étagère de classeurs, tous les classeurs d'un coup (« Ensemble »), ou liste des séries suivies |
| `/series` | `SeriesList` | catalogue des séries |
| `/series/:id` | `SeriesDetail` | une série : cartes, classeur (`?vue=classeur&level=n`), tableau de bord, réglages |
| `/collection` | `Collection` | « Mes cartes » : toutes les cartes possédées, filtrables |
| `/carnet` | `Tradebook` | carnet d'échange, à copier ou à imprimer |
| `/doublons` | `Duplicates` | filtre de « Mes cartes » |
| `/favoris` | `Favorites` | listes de favoris |
| `/historique` | `Batches` | lots d'ajout, annulables |
| `/echanges` | `Movements` | échanges, dons, ventes, pertes |
| `/inventaire` | `Inventory` | inventaire et pointages |
| `/import` | `Import` | importer une série, une collection ; sauvegarder |
| `/boutique` | `Shop` | diamants, classeurs, VIP, scans, offres |
| `/fonctionnalites` | `Features` | tout ce que fait l'application (à tenir à jour) |
| `/compte` | `Account` | compte, mot de passe, appareils, collections, suppression du compte |
| `*` | → `/` | |

**Un fichier par écran** (`app/pages.js`) : la première page ne charge que le
sien, ≈ 100 Ko compressés au lieu de 196. `preloadPages()` demande les autres
quand le navigateur n'a plus rien à faire, et passer de l'un à l'autre n'attend
pas. Après une mise en ligne, `reloadWhenOutdated()` recharge une page restée
ouverte dont les fichiers n'existent plus. Un écran de plus s'ajoute à `PAGES`.

`useDailyDiamonds()` (`features/economy/economyQueries.js`) reçoit les diamants du jour à l'ouverture ;
`DiamondsLink` (`app/layout/`) montre le solde et mène à la boutique.

### Les pages à lire — `client/public/`

`/supprimer-mon-compte` et `/licences` : du HTML et une feuille de style
(`document.css`), sans script, copiés tels quels par Vite et servis sans
extension. Elles se lisent sans compte. La première est l'adresse à donner à
Google Play (`docs/juridique.md`, sujet 6) ; la seconde est écrite par
`npm run licences`, jamais à la main. Une page de plus s'ajoute aussi à `DOCUMENTS` dans
`client/vite.config.js`, pour le développement.

## Navigation — `app/layout/navigation.js`

`NAV_GROUPS` est la **seule** définition des entrées :

| Groupe | Entrées |
|---|---|
| Ma collection | Tableau de bord, Mes séries, Mes cartes (`also` : `/doublons`, `/favoris`, `/historique`, `/echanges`, `/carnet`), Inventaire |
| Catalogue et outils | Catalogue des séries, Importer / sauvegarder, Fonctionnalités |

Sa forme dépend du profil d'appareil (`useTemplate().profile.nav`) :
**barre latérale** (ordinateur), **rail** (tablette), **onglets** en bas
(téléphone : `MOBILE_TABS` — Accueil, Mes séries, Mes cartes, Catalogue —
autour du bouton d'ajout, le reste dans la feuille « Plus »). Le sélecteur
de collection (`CategorySwitcher`) est en tête sous toutes les formes.

Règle des menus (2.2.0) : **ce qui n'est pas une destination n'est pas une
entrée**. Doublons et favoris sont des filtres de « Mes cartes » ; céder
une carte se fait depuis sa fiche.

## Session et collection active — `features/account/AuthProvider.jsx`

- `AuthProvider` lit `api.auth.me()` au démarrage. Un 401 (événement
  `UNAUTHORIZED_EVENT` émis par `shared/api/client.js`) remet en anonyme et vide le cache.
- `useAuth()` : `user`, `login`, `register`, `logout`, `update`,
  `can(permission)`, `switchCategory`.
- **Collection active** : `user.activeCategoryId`, envoyée à chaque requête
  en `X-Kibotos-Category`. En changer **réinitialise toutes les requêtes**
  du cache : chaque vue se recharge pour la nouvelle collection.
- `useCategories()` (clé `['categories']`, 60 s), `useActiveCategory()`.

## Appeler l'API

- `shared/api/client.js` envoie la requête (`credentials: 'same-origin'`) et
  transforme une erreur en `ApiError(message, status, body)` ; `message` est
  celui du serveur, en français, à montrer tel quel.
- Chaque fonctionnalité déclare ses adresses dans son `<x>Api.js`
  (`seriesApi`, `collectionApi`…) : un appel par route.
- Formats partagés : `shared/format/` (montants, nombres, dates). Une règle
  recopiée du serveur (`marketPrice`) vit dans le `domain/` de sa
  fonctionnalité.

## État serveur

**Lire** : un hook par vue, dans `<x>Queries.js`, avec sa clé de cache.

| Fichier | Clés |
|---|---|
| `series/seriesQueries.js` | `['series', …]`, `['cards', id, …]`, `['counts', …]` |
| `binders/binderQueries.js` | `['binder', id, …]` |
| `collection/collectionQueries.js` | `['collection', …]`, `['tags']` |
| `board/boardQueries.js` | `['board', …]`, `['stats']` |
| `batches/` · `favorites/` · `inventory/` · `movements/` | `['batches', …]`, `['favorites']`, `['inventory', …]`, `['movements', …]` |

**Écrire** : toujours par `useWrite()` (`shared/query/useWrite.js`), dans
`<x>Mutations.js`. Réussie, une écriture appelle `useRefreshCollection()`, qui
invalide toutes les vues tirées de la collection : **compteurs, classeur et
tableaux de bord se recalculent**. Une écriture qui contourne ce hook laisse
des compteurs périmés à l'écran.

**État d'affichage dans l'URL** : `useQueryState(defaults)` lit et écrit
les paramètres de recherche (`replace`, et `page` retiré dès qu'un autre
filtre change). Un affichage se partage et survit au rafraîchissement.
Aussi dans `shared/hooks/` : `useDebounced`, `useMediaQuery`, `useTheme` (clair
ou sombre).

## Composants à connaître

Dans `client/src/features/`, sauf mention contraire.

| Composant | Rôle |
|---|---|
| `shared/ui/` | la boîte à outils, un composant par fichier : `Button`, `Field`, `Input`, `Select`, `Modal`, `ToastProvider`, `Pagination`, `ProgressBar`, `EmptyState`… |
| `binders/components/Binder.jsx` | le classeur : il assemble ce que tiennent `useBinderLayout` (format), `useBinderPages` (où l'on est), `useBinderGestures` (balayage) et `useImmersive` (plein écran) |
| `binders/components/BinderStage.jsx` · `Pocket.jsx` · `GhostPocket.jsx` | la planche, calée sur la hauteur de la fenêtre ; une pochette ; ce qu'on voit au travers |
| `binders/components/BinderSide.jsx` · `domain/leafTurn.js` | un côté du classeur, et la feuille à deux faces qui s'y tourne |
| `binders/components/BinderToolbar.jsx` · `BinderSettingsSheet.jsx` | la ligne au-dessus du classeur, et la feuille de ses réglages |
| `binders/components/PhysicalBinder.jsx` · `physical/` | la fenêtre « Mon classeur » : pochettes, feuilles, couleur des pages, reliure, rangement, emplacement |
| `binders/components/arrange/` · `hooks/useArrange.js` | déplacer une carte, laisser une pochette vide, commencer une page |
| `binders/components/BinderBook.jsx` · `cover/` | un classeur fermé, et ses quatre mises en page |
| `batches/components/AddCardsModal.jsx` | la fenêtre d'ajout ; son lot vit dans `useBatchDraft` et `domain/draft.js` |
| `cards/components/CardTile.jsx` · `CardGrid.jsx` · `CardZoom.jsx` · `CardBack.jsx` | une carte : vignette, grille, visuel en grand, dos en SVG |
| `collection/components/detail/CardDetail.jsx` | la fiche d'une carte |
| `collection/components/FilterBar.jsx` | filtres et tris, liés à l'URL |
| `board/components/Board.jsx` · `shared/charts/` | le tableau de bord unique ; les graphiques SVG |
| `series/components/SeriesSettings.jsx` · `settings/` | réglages d'une série, une rubrique par fichier |
| `series/components/GoalPicker.jsx` · `collection/components/detail/CardPrintings.jsx` | choisir l'objectif d'une série, avec l'avancement de chacun ; les tirages d'une carte |
| `series/components/SeriesShelf.jsx` · `StarBinder.jsx` | l'étagère de « Mes séries », et le cœur d'un classeur |
| `series/components/BinderWall.jsx` · `WallSettings.jsx` | tous les classeurs, groupés par emplacement ; en ranger plusieurs d'un coup |
| `tradebook/components/TradeRow.jsx` · `TradePrint.jsx` | une carte du carnet ; la liste telle qu'elle s'imprime (`.tpl-print-only`) |
| `movements/components/MovementModal.jsx` | céder une carte, avec confirmation |
| `inventory/components/InventorySession.jsx` | un pointage |

`features/series/domain/goals.js` : `progressOf(series, level, key)`, **le** seul
endroit qui dit où en est un classeur pour l'objectif poursuivi ;
`features/cards/domain/missingPrintings.js`, les tirages qui manquent à une carte
détenue ; `features/series/domain/shelf.js`, les classeurs à ranger.

**Règles partagées avec le téléphone** : `binders/domain/binderWall.js` et
`freeCover.js`, `tradebook/domain/tradeTabs.js`, `shared/format/search.js`, et
celles du serveur sur les pochettes, sont importées
par `mobile/app/src/parties/regles.js`. Après une modification :
`npm run mobile:assemble`. Elles n'importent rien.

`features/binders/domain/binderThemes.js` : les 24 couvertures (seize couleurs
et huit matières) et `autoThemeKey()`. Le mobile importe ce fichier : après
une modification, lancer `npm run mobile:assemble`.

## Apparence : modèles d'affichage

Tout ce qui se voit vit dans `client/src/templates/`, séparé des écrans ;
le guide détaillé est `client/src/templates/README.md`.

- `<modèle>/tokens.css` : couleurs des thèmes clair et sombre, polices,
  rayons, ombres, durées, échelle `--viz-1` → `--viz-5` des graphiques.
- `<modèle>/config.js` : la **disposition** par appareil — `nav`
  (`sidebar`, `rail`, `tabs`), `modal` (`dialog`, `sheet`),
  `binderMaxSpread`, `density` — et le style de `motion`.
- `TemplateProvider.jsx` détecte l'appareil (`DEVICE_QUERIES` : `phone`
  < 640 px, `phoneLandscape`, `tablet` < 1024 px, `tabletLandscape`,
  `desktop`), pose `data-template`, `data-device`, `data-nav`… sur `<html>`,
  et expose `useTemplate()` et `usePresence()` (animation de sortie des
  fenêtres).
- Deux modèles : **Studio** (par défaut) et **Atelier**, choisis dans
  « Apparence », gardés dans `localStorage.template`.

**Règles** :

- **Jamais de couleur en dur dans un écran** : `var(--surface-*)`,
  `var(--text-*)`, `var(--line*)`, `var(--accent)`,
  `var(--tpl-selected-*)`, `var(--tpl-primary-*)`.
- Contraste mesuré : `node client/src/templates/check-contrast.mjs <modèle>`
  échoue si un couple passe sous son seuil (texte 4,5:1, bords et états
  3:1, chaque pas de `--viz-*` 3:1).
- Graphiques : une seule teinte par graphique, chaque barre porte sa valeur
  écrite (`CLAUDE.md` § 8).
- Moins de mouvement demandé par le système : les animations se coupent.
- **Rien sous 11 px**, les libellés à 0,72 rem ; un titre ou un nom de mesure ne
  se coupe pas ; 40 px sous le doigt (`pointer-coarse:`), 28 à la souris.
  `e2e/web-legibility.test.mjs` le mesure sur chaque écran, dans les deux modèles
  et les deux modes.

## Ajouter un écran

Voir [contribuer.md](contribuer.md#un-écran-web).
