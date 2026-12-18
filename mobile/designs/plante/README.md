# Kibôtos · L'herbier — maquette mobile « plante »

## Le concept

La collection est l'herbier d'un botaniste : chaque carte est un spécimen tenu
par des bandes de papier gommé sur une planche crème, et chaque manque est un
contour au crayon qui attend sa récolte. Tout pousse plutôt que glisser :
le menu sort de terre, les pages se soulèvent comme des feuilles de papier
épais, une planche complète reçoit le cachet d'une fleur pressée.

## Le menu : la tige

En bas de chaque écran, une bande de **terreau** (ligne d'encre ondulée, touffes
d'herbe). À gauche, un piquet indique où l'on est ; à droite, `106 / 141` ;
au centre, un **bourgeon** terre cuite sur sa pousse, qui se balance doucement.

- **Toucher le bourgeon** : la tige pousse (le trait se dessine), le bourgeon
  monte avec elle et **éclot en fleur** au sommet, et deux paires de **feuilles
  opposées** se déploient au passage, chacune une destination : Accueil et
  Mes séries, puis Classeur et Mes cartes. La fleur est l'action principale,
  **Ajouter des cartes**. La feuille de la page courante est foncée.
- **Le geste signature** : presser le bourgeon et **glisser vers le haut**. La
  tige suit le pouce, les feuilles s'ouvrent quand il les dépasse, la plus
  proche se fonce ; relâcher dessus y mène (un menu « à marquer », d'une seule
  main). Relâcher dans le vide : la tige reste ouverte (au-delà de la moitié)
  ou rentre sous terre.
- **Les racines** : sous la ligne de terre, une racine pivot et ses radicelles
  portent les entrées secondaires — Doublons et Favoris (qui ouvrent Mes cartes
  déjà filtrée), Catalogue des séries, Inventaire, Échanges, Historique,
  Importer / sauvegarder, Fonctionnalités.
- On referme par la **graine** posée au pied de la tige, par le voile, ou Échap.
  Tout tient sous le pouce : la fleur culmine au milieu de l'écran.

## Le classeur : les planches

- **Planche** : papier crème fibreux, 3 × 3 pochettes, posé sur une pile dont
  l'épaisseur diminue vers la fin de la série. En bas à droite, l'étiquette
  d'herbier imprimée (série, page, numéros, état).
- **Carte possédée** : son image, tenue par deux bandes de papier gommé aux
  bords déchirés ; « ×N » sur une rondelle de papier.
- **Pochette vide** : rectangle tracé **à main levée au crayon** (chacun a son
  tremblé, un repassage, une hachure dans le coin), le numéro en grand italique
  léger, et une **étiquette de spécimen** « à récolter » avec le nom de la carte.
- **Tourner la page** : la feuille du dessus **se soulève par son coin**
  (elle s'incline, grandit, son ombre s'allonge, un reflet court sur le papier)
  puis part à gauche et découvre la suivante, qui se pose. Revenir repose la
  feuille par-dessus. Au doigt, la feuille **suit le balayage** et se décide au
  lâcher ; flèches ← → du clavier ; l'adresse suit (`#/classeur/N`).
- **Page complète** (option « Marquer les pages complètes ») : un double liseré
  fougère encadre la planche et un **cachet terre cuite** s'imprime — une fleur
  pressée dont les cinq pétales s'ouvrent un à un, puis l'anneau
  « PLANCHE COMPLÈTE · HERBIER » frappe le papier, pendant que la feuille
  précédente se soulève. L'étiquette dit aussi, lisiblement, « complète ».
- **Réglages** dans une **chemise** qui monte du bas (la planche reste visible
  au-dessus) : la case à cocher, la **carte des pages** (16 mini-planches, chacune
  avec sa matrice 3 × 3 garnie / vide, son compte, sa jauge, une fleur si elle est
  complète ; « 7 complètes · 8 incomplètes · 1 vide »), et « Aller à la prochaine
  manquante », qui nomme la carte et la page, puis fait palpiter la pochette.
- La planche se cale sur la **hauteur** de l'écran : la barre « Page N sur 16 »
  reste au-dessus du sol de 360 × 640 à 430 × 932.

## Les filtres : la jardinière

Une bordure flottante (« Filtres et tri », résumé, nombre de cartes) ouvre la
**jardinière**, qui monte du sol jusqu'à mi-écran ; la page remonte pour que la
grille reste visible au-dessus, et se met à jour en direct.

- **Montrer** : quatre **étiquettes de pépinière** plantées dans une bande de
  terre — Toutes 141, Possédées 106, Manquantes 35, En double 84. Celle qu'on
  choisit est **tirée hors de terre** et se fonce.
- **Trier par** : quatre **sachets de graines** au bord cranté (Numéro, Valeur,
  Quantité, Date) ; le sachet choisi s'ouvre, son rabat se soulève. Le sens
  (croissant / décroissant) est une tige fléchée ; toucher deux fois un sachet
  l'inverse aussi.
- **Liste de favoris** : des étiquettes à œillet, l'œillet à la couleur de la
  liste.
- La recherche (nom sans accents, ou numéro : « 51 », « 051 », « 51/103 »)
  reste en haut de la grille.

## Les autres écrans

- **Accueil — le registre** : « 75 % » en grand chiffre doux, puis le **semis** :
  une case par carte du catalogue, une pousse par carte détenue (plus haute
  quand on en a plus d'exemplaires), une graine au crayon pour une manquante —
  toute la série d'un regard. Ensuite un **registre** à points de conduite
  avec les mots exacts (cartes différentes 106 / 141, exemplaires 351, cartes en
  double 84, exemplaires en trop 245, manquantes 35, valeur 98,24 €, et en
  sous-lignes 22 et 329), trois **pièces remarquables** montées sur papier, la
  répartition par nombre d'exemplaires (une seule teinte, chaque barre porte sa
  valeur) et un raccourci vers la prochaine carte à récolter.
- **Mes séries — l'étagère** : des **boîtes d'herbier** toilées à la couleur de
  chaque série (dégradé du thème + trame de lin), nouées d'un ruban de coton,
  avec une étiquette encadrée (code, nom, surnom, jauge, chiffres), un fanion
  « ×2 », sur des rayons de bois étiquetés A, B, C.
- **Fiche — le spécimen** : grande image montée (63 × 88, jamais déformée), nom,
  numéro, rareté, puis l'**étiquette d'herbier** complète (illustrateur, valeur,
  exemplaires, récoltée le, dernier ajout, favoris). « Ajouter un exemplaire » et
  « Favori » agissent en mémoire ; une carte manquante est montrée délavée sous
  un tampon « À récolter ».
- **Ajout — le carnet de récolte** : un carnet ligné à marge terre cuite ; champ
  avec suggestions (clavier ↑ ↓ Entrée), récoltes fréquentes en un toucher, dix
  lignes au plus (jauge de dix cases), **la dernière carte saisie remonte en
  tête** en se déployant ; « − » devient une petite plante fanée pour retirer la
  ligne ; « Valider le lot » met à jour les compteurs (en mémoire seulement).

## Palette (thème clair) et contrastes mesurés

Calcul WCAG 2 (luminance relative), script dans le bloc-notes de session.

| Couleur | Rôle |
|---|---|
| `#F4EDDB` papier | fond |
| `#FBF8EE` planche | planches, étiquettes, boutons |
| `#EFE6CF` chemise | volets, jardinière |
| `#E7DCC0` terreau | barre du sol, racines |
| `#2F2418` encre sépia | texte |
| `#5C4835` encre délavée | texte secondaire |
| `#857A6B` mine de plomb | contours (jamais du texte) |
| `#6E6354` mine lisible | texte au crayon |
| `#3E6837` fougère · `#2D4D29` fougère profonde | tige, feuilles, état choisi |
| `#DFE8C8` limbe | feuilles du menu, raccourcis |
| `#557F45` mousse | barres du graphique |
| `#94401D` terre cuite · `#A54C26` | action principale, valeur, cachet |
| `#E2AC34` pollen | cœur de la fleur (décor seulement) |

| Couple | Ratio | Exigé |
|---|---|---|
| encre / papier · / planche · / terreau | 12,97 · 14,26 · 11,11 | 4,5 |
| encre délavée / papier · planche · terreau · chemise · limbe | 7,39 · 8,12 · 6,33 · 6,94 · 6,79 | 4,5 |
| mine lisible / planche · papier | 5,53 · 5,03 | 4,5 |
| fougère profonde / limbe (feuille du menu) | 7,49 | 4,5 |
| crème / fougère profonde (feuille courante, piquet choisi) | 8,96 | 4,5 |
| crème / terre cuite `#94401D` (bouton principal) | 6,57 | 4,5 |
| terre cuite / papier · planche · terreau | 5,97 · 6,57 · 5,11 | 4,5 |
| terre cuite / sachet choisi `#F3DCCB` | 5,29 | 4,5 |
| encre / bouton inactif `#C9B8A6` | 7,86 | 4,5 |
| encre délavée / terre de la jardinière `#CDBE9C` | 4,70 | 4,5 |
| mine de plomb (contour de pochette) / planche · papier · chemise · terreau | 3,96 · 3,60 · 3,38 · 3,08 | 3 |
| barre mousse / planche · papier | 4,38 · 3,99 | 3 |
| tige fougère / planche | 6,10 | 3 |
| contour des pétales `#6F2F14` / papier | 8,59 | 3 |

Les boîtes de l'étagère gardent les couleurs de `binderThemes` ; leur texte est
toujours posé sur l'étiquette crème (encre sur crème : 14,26).

## Typographie

- **Fraunces** (variable, sous-ensemble latin, romain et italique), voix
  principale : titres, chiffres, noms de cartes, feuilles du menu. On joue de
  ses axes : `SOFT 100` partout (empattements arrondis, chiffres doux),
  `WONK 1` dans les titres italiques (les « f » et « h » qui penchent comme une
  écriture de botaniste), `opsz 144` en graisse 300 pour le grand « 75 % ».
- **Manrope** (variable) pour l'interface : libellés, boutons, petites
  capitales espacées des étiquettes imprimées.
- Le mot-symbole **Kibôtos** est composé en Fraunces italique, et son
  **circonflexe est une pousse** : deux cotylédons au-dessus du o.

## Grammaire des icônes

Dessinées pour le thème (symboles SVG dans la page) : **trait de plume unique**
de 1,6, bouts ronds, courbes jamais tout à fait régulières, et presque toujours
une **goutte d'encre pleine** comme signature. Le vocabulaire est végétal :
pot et pousse (Accueil), boîtes nouées (Mes séries), planche et feuille pressée
(Classeur), feuille cordée (Favori), deux feuilles jumelles (Doublons), **cernes
d'un tronc** (Historique), aigrettes de pissenlit (Fonctionnalités), graine qui
entre en terre (Importer), tiges à feuilles comme curseurs (Réglages), sachet
cranté (Filtres), flèches dont la hampe est une brindille, croix de deux
brindilles.

## Mouvement

Une seule courbe « de croissance » (`cubic-bezier(.2,.85,.25,1)`) : les choses
poussent, s'ouvrent, se posent. La tige se dessine en 560 ms, les feuilles se
déplient en cascade depuis leur pétiole, la fleur s'ouvre pétale par pétale ;
la feuille de papier se soulève en 660 ms ; le cachet éclôt puis frappe ; les
barres du graphique poussent ; les lignes du carnet se déploient en tête ;
les chemises montent du sol. Avec `prefers-reduced-motion: reduce`, tout est
instantané (aucune transformation, la page change d'un coup) et le bourgeon ne
se balance plus.

## Ce qui le rend unique

Un menu qui **pousse sous le pouce** et se parcourt d'un seul geste continu,
avec une hiérarchie botanique honnête (feuilles = pages, fleur = action,
racines = le reste). Des pochettes vides **dessinées au crayon**, chacune
différente. Une page qui tourne comme **une feuille de papier qu'on soulève**,
pas comme un livre. Une complétion célébrée par **une fleur pressée devenue
cachet**. Des filtres qui sont des **étiquettes qu'on tire de la terre** et des
**sachets qu'on ouvre**. Et un tableau de bord dont la pièce maîtresse est un
**semis** : toute la série, carte par carte, d'un coup d'œil.

## Pour l'intégrer à l'application

- Porter les variables de couleur et les axes de Fraunces dans un modèle
  `templates/herbier/` (`tokens.css` + `config.js`) et faire passer
  `check-contrast.mjs` ; ajouter un thème sombre (« herbier de nuit ») qui
  n'existe pas ici.
- Remplacer la barre d'onglets du profil `phone` par la tige (composant
  `Stem` piloté par `NAV_GROUPS` : 4 feuilles, la fleur, les racines), en
  gardant la barre latérale sur ordinateur.
- Brancher le classeur sur `GET /api/series/:id/binder` (`pageMap`,
  `pageStats`, `seek=missing`) et le mode transparent, absent ici ; la feuille
  soulevée remplacerait `tpl-leaf-fall-*` dans `Binder.jsx`.
- Brancher la jardinière sur `useQueryState` (filtres dans l'URL) et l'ajout sur
  `useCollectionMutations()` ; la remise à zéro du carnet seulement à l'ouverture.
- Polices à copier par npm (déjà là) ; les visuels restent ceux de
  `public/images/`.
