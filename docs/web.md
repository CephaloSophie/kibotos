# L'application web

L'espace des collectionneurs, à `/` une fois connecté. Code :
`client/index.html` → `client/src/main.jsx`.

**Pile** : React 18, React Router 6, TanStack Query 5, Tailwind CSS 4
(par `@tailwindcss/vite`), Vite 6, icônes `lucide-react`, polices
`@fontsource-variable` (Inter, Outfit, EB Garamond). Modules ES, JSX, sans
TypeScript.

## Lancer

| Commande | Effet |
|---|---|
| `npm run dev` | API sur 4000 et Vite sur <http://127.0.0.1:5173>, en rechargement à chaud ; Vite relaie `/api`, `/images`, `/media` vers le serveur (`VITE_API_PORT`) |
| `npm --prefix client run build` | compile les trois pages (`index`, `admin`, `vitrine`) dans `client/dist/` |
| `npm start` | recompile si besoin et sert tout sur 4000 |

En développement, Vite sert l'application à `/` **quelle que soit la
session** : la vitrine se voit sur `/decouvrir`
(plugin `kibotos-admin-fallback` de `vite.config.js`, qui sert aussi
`admin.html` sous `/admin`). La version affichée vient de
`__KIBOTOS_VERSION__`, posée par Vite depuis le `package.json` racine.

## Démarrage et routes

`main.jsx` : `QueryClient` (pas de rechargement au retour sur la fenêtre,
un seul nouvel essai sauf sur une erreur 4xx, `staleTime` 5 s), puis
`BrowserRouter` > `TemplateProvider` > `ToastProvider` > `AuthProvider` >
`App`.

`App.jsx` :

1. session en cours de lecture → `Spinner` ;
2. pas de session → `VersLaVitrine` : renvoie vers
   `/decouvrir?suite=<page>#entrer` (jamais vers `/`, voir
   [vitrine.md](vitrine.md)) ;
3. aucune collection choisie (`categoryIds` vide) → `Welcome` ;
4. sinon `Layout` et les routes :

| Route | Page | Rôle |
|---|---|---|
| `/` | `Dashboard` | tableau de bord de la collection (`<Board>`) |
| `/mes-series` | `MySeries` | étagère de classeurs ou liste des séries suivies |
| `/series` | `SeriesList` | catalogue des séries |
| `/series/:id` | `SeriesDetail` | une série : cartes, classeur (`?vue=classeur&level=n`), tableau de bord, réglages |
| `/collection` | `Collection` | « Mes cartes » : toutes les cartes possédées, filtrables |
| `/doublons` | `Duplicates` | filtre de « Mes cartes » |
| `/favoris` | `Favorites` | listes de favoris |
| `/historique` | `Batches` | lots d'ajout, annulables |
| `/echanges` | `Movements` | échanges, dons, ventes, pertes |
| `/inventaire` | `Inventory` | inventaire et pointages |
| `/import` | `Import` | importer une série, une collection ; sauvegarder |
| `/fonctionnalites` | `Features` | tout ce que fait l'application (à tenir à jour) |
| `/compte` | `Account` | compte, mot de passe, appareils, collections |
| `*` | → `/` | |

`pages/Login.jsx` ne sert plus qu'à l'administration.

## Navigation — `components/Layout.jsx`

`NAV_GROUPS` est la **seule** définition des entrées :

| Groupe | Entrées |
|---|---|
| Ma collection | Tableau de bord, Mes séries, Mes cartes (`also` : `/doublons`, `/favoris`, `/historique`, `/echanges`), Inventaire |
| Catalogue et outils | Catalogue des séries, Importer / sauvegarder, Fonctionnalités |

Sa forme dépend du profil d'appareil (`useTemplate().profile.nav`) :
**barre latérale** (ordinateur), **rail** (tablette), **onglets** en bas
(téléphone : `MOBILE_TABS` — Accueil, Mes séries, Mes cartes, Catalogue —
autour du bouton d'ajout, le reste dans la feuille « Plus »). Le sélecteur
de collection (`CategorySwitcher`) est en tête sous toutes les formes.

Règle des menus (2.2.0) : **ce qui n'est pas une destination n'est pas une
entrée**. Doublons et favoris sont des filtres de « Mes cartes » ; céder
une carte se fait depuis sa fiche.

## Session et collection active — `auth.jsx`

- `AuthProvider` lit `api.auth.me()` au démarrage. Un 401 (événement
  `UNAUTHORIZED_EVENT` émis par `api.js`) remet en anonyme et vide le cache.
- `useAuth()` : `user`, `login`, `register`, `logout`, `update`,
  `can(permission)`, `switchCategory`.
- **Collection active** : `user.activeCategoryId`, envoyée à chaque requête
  en `X-Kibotos-Category`. En changer **réinitialise toutes les requêtes**
  du cache : chaque vue se recharge pour la nouvelle collection.
- `useCategories()` (clé `['categories']`, 60 s), `useActiveCategory()`.

## Appeler l'API — `api.js`

- `api.<domaine>.<action>()` : un appel par route, sous `/api`,
  `credentials: 'same-origin'`.
- Une erreur devient `ApiError(message, status, body)` ; `message` est celui
  du serveur, en français, à montrer tel quel.
- Aussi : formats (`money`, `count`, `dateShort`, `dateLong`), `imageUrl`,
  `levelName`, `levelStats`, `levelsAvailable`, `marketPrice` (la même
  formule que le serveur), `MOVEMENT_KINDS`, `DEFAULT_SALE_PRICE`,
  `MAX_LEVELS`.

## État serveur — `hooks.js`

**Lire** : un hook par vue, avec sa clé de cache.

| Hook | Clé |
|---|---|
| `useSeriesList(params)` | `['series', 'list', params]` |
| `useSeries(id)` | `['series', id]` |
| `useTrackedSeries`, `useBoosters(ids)`, `useBinderLimits` | sous `['series', …]` |
| `useSeriesCards(id, params)` | `['cards', id, params]` |
| `useSeriesCounts`, `useBinder(id, params)` | `['counts', …]`, `['binder', id, params]` |
| `useCollectionCards`, `useCollectionSummary`, `useCardDetail`, `useDuplicateFacets` | `['collection', …]` |
| `useFavorites`, `useTags`, `useStats`, `useRarityStats` | |
| `useBatches`, `useBatch` | `['batches', …]` |
| `useBoard(scope)` | `['board', scope]` |
| `useInventory…`, `useMovements` | `['inventory', …]`, `['movements', …]` |

**Écrire** : toujours par `useCollectionMutations()`. Chaque mutation
appelle `useRefreshCollection()`, qui invalide `cards`, `counts`,
`collection`, `stats`, `favorites`, `tags`, `series`, `batches`, `binder`,
`inventory`, `movements` et `board` : **toute vue dérivée se recalcule**.
Une écriture qui contourne ce hook laisse des compteurs périmés à l'écran.

**État d'affichage dans l'URL** : `useQueryState(defaults)` lit et écrit
les paramètres de recherche (`replace`, et `page` retiré dès qu'un autre
filtre change). Un affichage se partage et survit au rafraîchissement.
Aussi : `useDebounced`, `useMediaQuery`, `useTheme` (clair ou sombre),
`useDefaultSeries`.

## Composants principaux

| Composant | Rôle |
|---|---|
| `ui.jsx` | la boîte à outils : `Button`, `Badge`, `Chip`, `Field`, `Input`, `Select`, `Textarea`, `Switch`, `Modal`, `ToastProvider` / `useToast`, `Pagination`, `ProgressBar`, `ProgressRing`, `EmptyState`, `Spinner`, `SkeletonGrid`, `Stat`, `cx` |
| `Layout.jsx` | navigation, feuille « Plus », bouton d'ajout |
| `Binder.jsx` | le classeur (1 200 lignes) : pages, double page, feuille qui tourne (`leafClass()`), plein écran, pochettes transparentes (`DEPTH_FADE`, `DEPTH_BLUR`), carte des pages, balayage |
| `BinderBook.jsx` | l'étagère de classeurs de « Mes séries », les couvertures |
| `CardBack.jsx` | le dos d'une carte, en SVG |
| `AddCardsModal.jsx` | la fenêtre d'ajout : lot, booster, dernière carte en tête |
| `CardTile`, `CardGrid`, `CardDetail`, `CardZoom` | cartes : vignette, grille, fiche, visuel en grand |
| `Board.jsx`, `charts.jsx` | le tableau de bord unique (collection, série, liste) et ses graphiques SVG |
| `FilterBar.jsx` | filtres et tris, liés à l'URL |
| `GoalPicker.jsx` | choisir l'objectif d'une série, avec l'avancement de chacun ; `missingPrintings()` dit les tirages manquants d'une carte |
| `SeriesSettings.jsx` | réglages d'une série : surnom, fois, noms de niveaux, couvertures, classeur d'accueil, booster (série privée) |
| `MovementModal.jsx` | céder une carte (échange, don, vente, perte), avec confirmation |
| `InventorySession.jsx` | un pointage |
| `CheckCardModal`, `NewCardModal`, `BulkCollection`, `BinderImport` | vérifier une carte, en créer une, saisir en texte, recharger un classeur |
| `CategorySwitcher.jsx` | choix de la collection active |

`goals.js` : `progressOf(series, level, key)`, **le** seul endroit qui dit où en
est un classeur pour l'objectif poursuivi ; et la lecture des intervalles de
l'administration (`readRanges`, `writeRanges`).

`binderThemes.js` : les 24 couvertures (`BINDER_THEMES`, seize couleurs et
huit matières) et `autoThemeKey()`. **Source** de la copie du mobile :
après une modification, lancer `node mobile/app/tools/couvertures.mjs`.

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

## Ajouter un écran

Voir [contribuer.md](contribuer.md#un-écran-web).
