# Journal des versions

Une entrée par version de Kibôtos. La version est une seule, partout : celle du
`package.json` racine (`npm run version:set`, `CLAUDE.md` section 20).

## 2.0.7 — 19 décembre 2026

### Mobile : zoomer sur la référence

Premier essai sur un vrai téléphone : la référence de la carte restait
illisible dans le viseur, cadré sur la carte entière.

- **Zoom** dans le viseur : pincement à deux doigts, ou paliers 1×, 2×, 3×…
  Le zoom de la caméra elle-même quand le navigateur l'ouvre (de vrais pixels
  en plus) ; sinon celui de l'image. Retenu d'une fois sur l'autre.
- **Caméra arrière en 4K** quand elle le permet, au lieu de 1080p : le WebView
  d'Android (159, essayé sur l'émulateur) n'ouvre pas le zoom de la caméra,
  les pixels en plus doivent venir de là.
- **Deux cadrages**, au choix sous l'image, le dernier retenu :
  - **Référence** (par défaut) : plus de cadre aux dimensions de la carte,
    une fenêtre large où placer la seule ligne `30C FR 001/128`, avec un
    exemple tiré de la série affichée. La carte lue est **proposée**, avec
    son image, et un toucher sur « Ajouter » la fait entrer dans le lot.
  - **Carte entière** : le viseur d'avant ; le texte propose, l'illustration
    confirme, la carte entre seule.
- Pourquoi un toucher en cadrage Référence : sans l'illustration, rien ne
  confirme la lecture, et le moteur peut se tromper toujours de la même façon
  (sur le banc d'essai, la 147 lue « 157 » quatorze fois de suite). Règle
  d'or : ne jamais ajouter une mauvaise carte. Mesures et question ouverte :
  `mobile/LECTEUR.md`, section 15.
- La lecture comprend mieux la référence : le symbole de rareté « ● » collé
  au total (`072/1280`), la barre lue comme un 7 (`1097128`), une lettre
  collée devant le numéro quand elle ne peut désigner aucune autre carte.

## 2.0.6 — 19 décembre 2026

### Inscription libre, classeurs limités

- L'**inscription reste ouverte**. Ce qu'un compte occupe est borné par sa
  **limite de classeurs** : **3 par défaut**. Un classeur, c'est une série
  suivie faite une fois ; une série faite trois fois en prend trois.
- L'**administration** (Comptes → « Classeurs par compte ») règle ce défaut,
  de 1 à 1 000, et peut donner à un compte précis sa propre limite. Réservé au
  super administrateur, journalisé.
- **Seule une hausse est refusée**, avant toute écriture : suivre une série de
  plus, ou la faire une fois de plus. Une limite abaissée ne retire rien.
- Une série **importée** ou créée sans classeur libre entre quand même, sans
  être suivie : aucune carte ne se perd, un avertissement le dit.
- « Mes séries » affiche « 2 classeurs sur 3 · encore 1 libre » ; les
  réglages d'une série bornent le nombre de fois.

### Mobile : Mes séries et Mes classeurs

- Deux écrans distincts, dans les sept thèmes : **Mes séries**, un classeur
  par série marqué ×N, et **Mes classeurs**, un par fois, chacun à sa
  couverture, avec la limite du compte.
- L'entrée « Classeur » du menu devient **« Mes classeurs »** : elle mène à
  l'étagère au lieu de sauter dans le classeur de la série affichée.
- La **couverture de n'importe quel classeur** se choisit, quelle que soit la
  série affichée, depuis « Mes classeurs » ou les Réglages. La bascule
  « Un classeur par fois » des Réglages disparaît : chaque étagère a son écran.

### Mobile : retour d'une carte agrandie

- Le bouton de la fiche d'une carte ramène à **la page d'où on l'a ouverte**
  — la page du classeur, « Mes cartes »… — et dit laquelle, même après
  plusieurs « carte suivante ». Il menait toujours à « Mes cartes ».
- Dans le thème Le grand large, il « redescend » vers le classeur des abysses
  et « remonte » vers les autres pages.

### Mise en ligne

- `npm run deploy` met en ligne **`main` tel qu'il est sur GitHub** : le
  commit `origin/main`, extrait et construit dans un dossier temporaire. Le
  script refuse de partir si le dossier local en diffère.
- Le commit en ligne est écrit dans `/opt/kibotos/REVISION`, sans être exposé
  publiquement.

### Données

- Aucune migration : la limite se calcule à partir des séries suivies
  existantes, et un compte au-dessus garde tout.

## 2.0.5 — 19 décembre 2026

### Booster par série

- L'**administration** règle, série par série, combien de cartes un lot
  d'ajout accepte avant validation : de 1 à 50, **50 sans réglage**.
- Elle choisit aussi si une **carte répétée compte** à chaque fois (tous les
  exemplaires) ou une seule (cartes différentes).
- Le propriétaire d'une **série privée** règle le sien : dans les réglages de
  la série, ou par `booster` dans le JSON d'import.
- Le **serveur fait foi** : il refuse un lot trop lourd avant toute écriture,
  série par série dans un lot mêlé. Une correction de lot n'est refusée que si
  elle l'alourdit.
- La fenêtre d'ajout du web et l'écran Ajouter des sept thèmes mobiles (clavier,
  boutons +, caméra) s'arrêtent au booster.

### Classeurs et couvertures

- Une série faite N fois, ce sont **N classeurs**. Le 1ᵉʳ exemplaire d'une
  carte garnit le premier, le 2ᵉ le second : une carte n'est jamais dans deux
  classeurs, et rien n'est à reprendre dans les données.
- **Mes séries** : l'étagère repliée montre un classeur par série, marqué ×N ;
  dépliée, un classeur par fois, chacun à sa couverture. Sur mobile, le choix
  se fait dans les Réglages.
- **24 couvertures** : seize couleurs et huit matières (or, argent, cuir,
  kraft, carbone, holographique, denim, marbre). Leur contraste est mesuré par
  un test.
- Pour **chaque classeur**, on choisit :
  - sa couleur ou sa matière ;
  - un titre libre ;
  - les informations affichées : série, code, pourcentage, cartes, ×N, valeur ;
  - la mise en page : classique, bandeau, tranche ou centrée — sur le web
    seulement, les thèmes mobiles gardant leur forme.
- Sur mobile, **ouvrir le classeur 2** montre la série au niveau 2, sous un
  bandeau qui le rappelle.

### Données

- **Migration au premier démarrage** (`server/src/migrate-boosters.js`) :
  jusqu'à la 2.0.4, tout lot s'arrêtait à 10 cartes différentes. Les séries qui
  existaient avant, dont **Règne Delta**, gardent donc ce booster de 10.
- Elle ne passe qu'une fois (collection `migrations`). Au journal de
  l'administration, elle est signée « Système ».
- Nouveaux champs : `series.booster`, `userSeries.covers`. Aucune donnée de
  collection n'est modifiée.

### Exploitation

- `npm run deploy` fait une **sauvegarde complète** de la base du serveur avant
  de copier et de relancer.
- **MongoDB local** :
  - limite de fichiers ouverts portée à 64 000 (`docker-compose.yml`) ;
  - à 1 024, il s'était arrêté deux fois pendant les tests.
- **Tests** :
  - une seule base jetable par exécution de `npm test`, vidée par chaque
    fichier ;
  - les bases laissées par une exécution interrompue sont supprimées à la
    suivante.

## 2.0.4 — 18 décembre 2026

- Kibôtos **en ligne** sur <https://kibotos.cephalosophie.com> (PM2, Nginx,
  Let's Encrypt), à côté des autres applications du serveur, sans les toucher.
- L'**APK** joint ce serveur.
- Une **version unique**, affichée dans le web, l'administration et le
  mobile, écrite partout par `npm run version:set`.
- **Lecteur de cartes** par caméra dans l'application mobile ; un
  **identifiant** par carte (`DLR-fr-007/103`).
