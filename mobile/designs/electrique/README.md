# Kibôtos · Haute tension (`electrique`)

## Le concept

La collection est une **armoire électrique** : chaque écran est un panneau de tôle
graphite, chaque compteur un module sur rail DIN avec son étiquette de repérage et
son afficheur LCD, chaque page du classeur une carte de circuit dont les pochettes
sont des cellules. Une seule règle de couleur : **le jaune tension est ce qu'on
actionne, le bleu d'arc est ce qui est acquis** (chargé, sous tension, complet).

## Le menu : le disjoncteur

En bas à droite, à portée du pouce, un **mini-tableau** : un tronçon de rail DIN qui
porte deux modules, un **bouton poussoir** jaune (Ajout) et un **disjoncteur** (Menu).

- **Le geste** : relever le levier du disjoncteur avec le pouce (glisser vers le
  haut ; un simple toucher ou Entrée marchent aussi). Le levier claque en position
  « I », un éclat d'arc part du module, le voyant passe au bleu.
- **Le schéma unifilaire** monte alors du bas : un vrai schéma à deux rails
  d'alimentation. Le courant part du disjoncteur, longe la barre de distribution,
  monte les rails et entre dans chaque destination par une dérivation munie de son
  fusible ; chaque nœud **s'allume à l'instant où le courant l'atteint** (allumage
  hésitant de tube fluorescent), puis des charges continuent de circuler
  lentement sur les pistes.
- **Ajouter des cartes** est le **circuit principal Q0** : grand module jaune collé
  au disjoncteur, alimenté en premier par une piste jaune épaisse.
- **Q1 à Q4** (Accueil, Mes séries, Classeur, Mes cartes) sont les départs, repérés
  comme dans une vraie armoire ; le départ courant porte « · ici ».
- Les huit entrées secondaires sont un **bornier X1** : Doublons et Favoris mènent à
  Mes cartes filtrées, les six autres sont marquées honnêtement « non raccordé ».
- Toucher un nœud : il s'illumine, le levier retombe, on y est. Rabaisser le levier,
  toucher le fond ou Échap referment.

L'en-tête du schéma porte ΚΙΒΩΤΟΣ en lettres d'un seul trait, comme gravées au
pantographe — et son **Ω est l'ohm**, en jaune. Dans la barre du haut, le **Ô** de
KIBÔTOS est le **symbole marche/arrêt** (CEI 60417-5009) : son trait vertical, en
jaune, tient lieu d'accent circonflexe.

## Le classeur

- **Une page = une carte de circuit** à vernis graphite, trous de fixation aux coins,
  pochettes séparées par un **treillis de cuivre** avec ses vias.
- **Carte possédée** : l'image sous une pochette plastique à peine brillante ; « ×N »
  sur une étiquette jaune de calibre.
- **Pochette vide = cellule éteinte** : verre sombre, contour en pointillé, voyant
  éteint, **numéro** en grand et nom de la carte dessous.
- **Tourner la page** : un **arc électrique** bleu-blanc balaie la planche dans le
  sens de lecture ; derrière lui la nouvelle page est révélée, et ses cellules
  **s'allument colonne par colonne** au passage de l'arc, l'ancienne page
  s'assombrit devant. Boutons ‹ ›, balayage du doigt (gestes franchement
  horizontaux seulement), flèches ← → ; l'adresse suit (`#/classeur/N`). En bout de
  classeur, la planche bute.
- **Page complète** (option « Marquer les pages complètes ») : la page passe **sous
  tension** — le treillis de cuivre devient bleu d'arc et brille, une surtension le
  traverse, une plaque « Chargée à 100 % » (avec sa jauge de batterie) se pose sur
  le bord.
- Au-dessus : une **barre de 16 segments**, une par page (bleu = complète, jaune
  proportionnel = incomplète, sombre = vide). Dessous : « Page N sur 16 » dans un
  afficheur, et une ligne de lecture (cartes 010 → 018 · 9/9 garnies).
- **Réglages** : un **coffret** qui monte du bas, bordé d'une bande de mise en garde.
  Interrupteur à bascule I/O, **carte des pages** (16 modules avec numéro, N/9 et une
  jauge de 9 segments qui montre *quelles* pochettes manquent ; « 7 complètes ·
  8 incomplètes · 1 vide » ; un toucher y mène et referme), **Aller à la prochaine
  manquante** (avec la page cible annoncée).

## Les filtres

Le bouton **Filtres** ouvre un **tableau de commande** qui se déplie sous la
recherche (bande de mise en garde en tête) et laisse la grille visible dessous, qui
se met à jour en direct :

- **État** : une rangée de **quatre disjoncteurs sur rail**, un seul enclenché à la
  fois (Toutes 141 · Possédées 106 · Manquantes 35 · En double 84).
- **Tri** : un **commutateur à curseur** à quatre positions (numéro, valeur,
  quantité, date) et un inverseur de sens.
- **Listes de favoris** : un vrai **bloc d'interrupteurs DIP** bleu, un par liste.
- Le bouton affiche le nombre de commandes actives ; la recherche accepte un nom
  (sans accents), « 51 » ou « 51/103 ». Trier par valeur affiche la cote sous chaque
  carte.

## Palette et contrastes mesurés

Mesures WCAG faites sur les couples réellement employés (script de calcul de
luminance relative).

| Usage | Couleurs | Contraste |
|---|---|---|
| Texte principal | `#EEF1F5` / `#0A0C0F` | 17,28:1 |
| Texte principal sur module | `#EEF1F5` / `#1D232B` | 13,96:1 |
| Texte secondaire | `#B3BCC8` / `#1D232B` | 8,24:1 |
| Texte discret, sur fond | `#8D99A8` / `#0A0C0F` | 6,76:1 |
| Texte discret, module le plus clair | `#8D99A8` / `#262D37` | 4,79:1 |
| Nom dans une pochette éteinte | `#8D99A8` / `#121920` | 6,12:1 |
| Numéro de pochette éteinte | `#B3BCC8` / `#121920` | 9,23:1 |
| Jaune tension sur encre | `#FFD60A` / `#0A0C0F` | 13,87:1 |
| Encre sur jaune (boutons, ×N, repères Q) | `#0A0C0F` / `#FFD60A` | 13,87:1 |
| Encre sur bas de bouton jaune | `#0A0C0F` / `#EDC200` | 11,49:1 |
| Code « Q0 · circuit principal » | `#3D3200` / `#FFD60A` | 8,99:1 |
| Bleu d'arc sur encre | `#A6E1FF` / `#0A0C0F` | 13,83:1 |
| Encre sur plaque « Chargée » | `#0A0C0F` / `#A6E1FF` | 13,83:1 |
| Chiffres LCD | `#D5F1FF` / `#071218` | 16,10:1 |
| Indication du champ de saisie | `#6F8A99` / `#071218` | 5,21:1 |
| Étiquette de repérage | `#17140D` / `#ECE6D3` | 14,73:1 |
| Surnom sur étiquette | `#4A4436` / `#ECE6D3` | 7,75:1 |
| Plaque signalétique (valeurs / intitulés) | `#101317` · `#39404A` / `#B7BEC7` | 9,94 · 5,58:1 |
| Chiffres du bloc DIP | `#FFFFFF` / `#1D4C8C` | 8,52:1 |
| Cuivre clair (icônes du bornier) | `#F0A869` / `#1A2027` | 8,21:1 |
| Liste « Coup de cœur » | `#F43F5E` / `#141A20` | 4,77:1 |
| **Bords et indicateurs (≥ 3:1)** | | |
| Bord de contrôle sur fond / sur module | `#66727F` / `#0A0C0F` · `#1D232B` | 3,99 · 3,22:1 |
| Segment de charge allumé / éteint | `#FFD60A` / `#212830` | 10,54:1 |
| Segment complet / éteint (carte des pages) | `#A6E1FF` / `#2A323C` | 9,16:1 |
| Barre du graphique sur l'écran | `#FFD60A` / `#071218` | 13,42:1 |
| Levier du disjoncteur sur sa fente | `#FFD60A` / `#07090B` | 14,13:1 |
| Piste de cuivre au repos | `#8C5730` / `#0A0E11` | 3,25:1 |

Les couvertures de classeur reprennent `binderThemes` : l'encre de chaque thème
utilisé dépasse 4,5:1 sur les deux extrémités du dégradé (cuivre, le plus serré :
4,60:1), et le nom de série est posé sur une étiquette crème (14,73:1). Le graphique
n'a **qu'une teinte** (jaune) et **chaque barre porte sa valeur écrite**.

## Typographie

- **Unbounded** (variable, 400–800) : titres, noms de cartes, libellés de nœuds,
  boutons. Sa largeur donne l'aplomb des plaques industrielles.
- **JetBrains Mono** (variable) : tous les chiffres (afficheurs LCD, compteurs,
  numéros, ×N, valeurs), les repères (Q1, X1), les étiquettes et les légendes —
  chiffres tabulaires, alignés comme sur un appareil de mesure.
- Fichiers `latin` seulement, copiés dans `fonts/`, déclarés en `@font-face`.
- Champs de saisie en 16 px au moins (18 px pour la saisie d'ajout).

## Grammaire des icônes

Dessinées pour le thème (`<symbol>` dans la page) : **traits de circuit**, trait de
1,8, extrémités carrées, **angles droits**, et **un nœud plein là où le courant
entre** (le haut du tableau pour Accueil, le bout du rail pour Mes séries, une
intersection du treillis pour Classeur, la base du mât pour Favoris…). La seule
oblique admise est celle de la **lame d'interrupteur** : chevrons, croix, loupe.
Aucun éclair : rien qui rappelle un symbole d'énergie.

## Mouvement

- Disjoncteur : claquement du levier (ressort), éclat d'arc, courant qui court sur
  les pistes à vitesse constante, nœuds qui s'allument à l'arrivée, charges qui
  circulent ensuite.
- Pages : balayage d'arc de 480 ms, allumage des cellules colonne par colonne,
  surtension du treillis sur une page complète, butée en bout de classeur.
- Accueil : autotest des afficheurs à la mise sous tension (tous les segments
  « 8 », puis la mesure), barres du graphique qui montent.
- Lot d'ajout : la ligne branchée en tête jette un éclair bleu.
- `prefers-reduced-motion: reduce` : tout est coupé (états finaux immédiats, pas de
  charges circulantes, pas de balayage).

## Ce qui le rend unique

Le menu n'est pas une barre d'onglets mais un **organe à manœuvrer** — on met
l'application sous tension — et sa carte de navigation est un **schéma électrique
réel**, câblé à la mesure de l'écran. La matière porte la structure : un compteur
*est* un module DIN, une page *est* une carte de circuit, une pochette vide *est*
une cellule éteinte, une page complète *se charge*, un lot d'ajout *est* un bornier
de 10 bornes, une fiche carte *est* une plaque signalétique rivetée.

## Pour l'intégrer à l'application

- Porter les jetons (couleurs, rayons, mouvements) dans un modèle
  `templates/electrique/tokens.css` et la disposition (`nav: 'breaker'`) dans son
  `config.js` ; le schéma doit lire `NAV_GROUPS` au lieu d'une liste en dur.
- Brancher le schéma sur le routeur React et câbler les six entrées « non
  raccordé ».
- Classeur : reprendre `pageMap` / `pageStats` du serveur, les niveaux (`runs`),
  la double page sur grand écran et le mode transparent (le treillis de cuivre devra
  laisser voir les cartes vues au travers).
- Ajout : passer par `useCollectionMutations()` et la vraie série par défaut ;
  la rangée « Rebrancher » devrait lire les derniers lots.
- Mesurer un thème clair si l'application en garde un (celui-ci n'existe qu'en
  sombre).
