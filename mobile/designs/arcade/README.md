# Kibôtos · Arcade — « La borne »

## Le concept

Le téléphone devient une borne d'arcade de collection, restaurée plutôt que
parodiée : un caisson noir bordé d'un jonc magenta, un fronton éclairé par
derrière, un écran cathodique dans son cadre, et un pupitre de commande en bas.
La collection se joue comme une partie : chaque page du classeur est un
*stage*, chaque pochette vide une case de sélection pas encore débloquée, et
une page complète se termine par « Stage clear ».

## Le menu et son geste : le pupitre

Le bas de l'écran n'est pas une barre d'onglets, c'est un **panneau de
commande** posé sous l'écran, à portée de pouce :

| Commande | Rôle |
|---|---|
| **Croix directionnelle** | contextuelle, son étiquette le dit : *Pages* dans le classeur (◀ ▶ tournent, ▲ ▼ sautent à la page incomplète précédente ou suivante), *Cartes* sur une fiche, *Vues* dans Mes cartes, *Écrans* ailleurs, *Curseur* dans le menu. Les flèches du clavier l'actionnent, et l'on voit le bras de la croix s'allumer. |
| **Monnayeur « INSERT COIN »** | l'action principale, *Ajouter des cartes*. Une pièce tombe dans la fente éclairée, puis l'écran d'ajout s'ouvre. |
| **A** (magenta, le plus à droite, sous le pouce) | ouvre le menu **SELECT STAGE** ; dans le menu, A = *OK*. |
| **B** (cyan) | *Retour* ; ferme le menu, la feuille de réglages ou les codes de triche. |

**SELECT STAGE** monte depuis le pupitre et se dévoile ligne par ligne, du bas
vers le haut. Les quatre écrans principaux (*Stages*) et INSERT COIN sont en
bas, sous le pouce ; les entrées secondaires (*Bonus stages* : Doublons,
Favoris, Inventaire, Échanges, Historique, Catalogue des séries, Importer /
sauvegarder, Fonctionnalités) au-dessus. On touche une tuile, ou bien on
déplace le curseur « 1P » (quatre équerres qui clignotent) à la croix, puis A.
Doublons et Favoris ouvrent Mes cartes filtrées ; les autres annoncent qu'ils
ne font pas partie de la maquette.

Le **crédit** du fronton compte les exemplaires ajoutés pendant la session.

## Le classeur

- **Une page = un stage** : « STAGE 03 », « Page 3 sur 16 », grandes flèches
  sous la page, balayage du doigt (gestes franchement horizontaux seulement),
  flèches du clavier, croix du pupitre. Sous le numéro, 16 points résument tout
  le classeur : or = complète, cyan = incomplète, creux = vide.
- **Pochette vide** : une case de sélection verrouillée, rayée, bordée de
  pointillés, avec un « ? » pixel magenta et le numéro de la carte en VT323.
  Un toucher ouvre sa fiche.
- **Tourner la page** : la page se défait en blocs de 12 px dans le sens du
  geste (la page suivante arrive par la droite), une traînée de phosphore
  magenta et cyan en tête, puis la nouvelle page se recompose de la même
  façon. 420 ms, sur un `<canvas>` posé sur la page.
- **Page complète** : cadre doré et plaque **« ★ STAGE CLEAR ★ »** posée à
  cheval sur le bord ; en arrivant sur la page, la plaque surgit, le texte se
  tape lettre à lettre et les étoiles clignotent.
- **Réglages = « SERVICE MODE »**, comme le menu de test caché derrière la
  porte d'une borne : *Marquer les pages complètes* est un **interrupteur DIP**
  (curseur blanc dans un bloc rouge, ON / OFF) ; la **carte des pages** montre
  16 cases avec leur jauge à 9 segments, une par pochette, et le décompte
  « 7 complètes · 8 incomplètes · 1 vide » ; « Aller à la prochaine
  manquante » reste collé en bas de la feuille.

## Les filtres : les codes de triche

Un bouton à manette ouvre, sous la recherche, un panneau **CODES DE TRICHE**
qui pousse la grille au lieu de la cacher. La vue se choisit dans une **grille
de sélection de personnage** (« Vue · choisissez votre joueur ») : Toutes,
Possédées, Manquantes, En double, chacune avec son compteur, l'élue marquée
« 1P ». Le tri et la liste de favoris sont des **sélecteurs d'options à la
manière des menus d'arcade** (◀ Valeur ▶), avec un bouton d'ordre. Le bouton
affiche le nombre de codes actifs et un résumé en clair (« Manquantes · valeur
décroissant ») reste visible quand le panneau est fermé. La croix du pupitre
fait défiler les vues. La recherche accepte un nom ou un numéro (51, 051,
51/103).

## Palette — contrastes mesurés (WCAG)

| Usage | Couple | Contraste |
|---|---|---|
| Texte principal `--ink` | `#f4f0ff` sur `--crt2` `#151933` | 15,39:1 |
| Texte principal | `#f4f0ff` sur l'écran `--crt0` `#070912` | 17,75:1 |
| Texte secondaire `--ink2` | `#c3bde6` sur `#151933` | 9,63:1 |
| Texte tertiaire `--ink3` | `#9a95c8` sur `#151933` | 6,16:1 |
| Texte d'aide des champs | `#9a95c8` sur `#05060d` | 7,23:1 |
| Scores `--yel` | `#ffd23f` sur `--crt1` `#0d1022` | 13,05:1 |
| Données `--cyan` | `#52e5ff` sur `#151933` | 11,50:1 |
| Accent `--mag` | `#ff5ccf` sur `#151933` | 6,30:1 |
| **Bords de contrôle** `--ctl` | `#6d72b4` sur `#151933` / `#070912` | 3,87:1 / 4,46:1 |
| Bouton jaune | `#1a1200` sur `#ffd23f` | 12,86:1 |
| Bouton cyan | `#00242e` sur `#52e5ff` | 10,85:1 |
| Bouton magenta, lettre A | `#2a0020` sur `#ff5ccf` | 6,86:1 |
| Lettre B | `#002530` sur `#52e5ff` | 10,72:1 |
| Plaque « Stage clear » | `#2a1500` sur `#ffd23f` | 12,06:1 |
| Badge « ×N » | `#ffd23f` sur `#07080f` | 13,84:1 |
| Étiquettes du pupitre | `#c3bde6` sur `#1c1533` | 9,75:1 |
| « INSERT COIN » | `#ffd23f` sur `#1c1a2e` | 11,76:1 (≈ 5,5:1 au creux du clignotement) |
| Pochette vide : numéro / « ? » / pointillés | sur `#0e1127` | 10,41 / 6,81 / 4,18:1 |
| Barres du graphique | `#52e5ff` sur `#0b0d1b` | 12,88:1 |

Les cadres restés sous 3:1 sont purement décoratifs (conteneurs, cadre de
page) ; tout ce qui se touche porte un bord `--ctl` ou un fond plein. Les
petites bornes de Mes séries reprennent les couleurs mesurées de
`binderThemes` (encre du thème sur son dégradé) ; sur leur écran noir, la
jauge prend la plus lumineuse des deux couleurs du thème.

Le graphique n'a qu'une teinte (cyan) et chaque barre porte sa valeur écrite ;
**une case = une carte**, la barre est littéralement un compteur.

## Typographie

- **Pixelify Sans** (principale) en graisse 400 uniquement : au-dessus, le
  « C » se referme et se lit « O ».
- **VT323** pour **tous les chiffres**, même au fil d'une phrase (`nums()`
  dans `app.js`) : le « 5 » de Pixelify se lit « S ». VT323 sert aussi aux
  champs de saisie, comme un écran d'entrée de nom.
- **Press Start 2P** avec parcimonie, pour les titres, à 8, 12 ou 16 px pour
  rester sur sa grille. Ses capitales accentuées sont tassées (le « Î » se lit
  « i ») : aucun titre pixel ne porte de Î, d'où « Tableau d'honneur » plutôt
  que « Pièces maîtresses ».
- Le mot-symbole **KIBÔTOS** est dessiné au pixel (dans `app.js`) : bandes de
  couleur par rangée, du jaune pâle au magenta, comme les frontons peints des
  années 80, ombre portée violette, accent circonflexe cyan.

## Grammaire des icônes

Pixel art sur une grille 16 × 16, `shape-rendering: crispEdges`, affiché à 16,
24 ou 32 px pour tomber sur des pixels entiers. Chaque icône est **écrite en
clair dans `app.js`** (`PIX`), une chaîne par rangée, en trois tons : `#` trait
(couleur courante), `+` ombre à 42 %, `*` accent (`--ic2`). Le script en tire
le `<svg>` de symboles au démarrage. Les quatre flèches viennent d'un seul
dessin, retourné ou transposé. Une borne pour l'accueil, une étagère de
classeurs, une page à anneaux, une pièce pour l'ajout, un interrupteur DIP pour
les réglages, une disquette pour la sauvegarde, une manette pour les codes de
triche. Le favicon est la petite borne, aux trois couleurs du fronton.

## Le mouvement

Tout bouge **par paliers** (`steps()`), jamais en glissé doux : c'est ce qui
fait « borne ».

- Changement d'écran : **balayage du canon à électrons**, l'image se dévoile de
  haut en bas en 12 lignes, un trait cyan en tête (300 ms).
- Menu : monte du pupitre ligne à ligne. Feuilles : 6 crans.
- Classeur : fondu en pixels directionnel ; « Stage clear » tapé lettre à
  lettre ; petite secousse quand on bute sur la première ou la dernière page.
- Accueil : les meilleurs scores défilent en comptant ; la jauge s'allume case
  par case.
- Fiche : « 1UP » s'envole quand on ajoute un exemplaire.
- `prefers-reduced-motion: reduce` coupe tout : changements instantanés, aucun
  clignotement.

## Ce qui le rend unique

Le menu est un **objet physique** : une croix, deux boutons et un monnayeur,
dont les étiquettes changent selon l'écran. On peut parcourir toute
l'application au pouce sans viser une seule tuile, comme on choisit un niveau
sur une borne. Les réglages sont un *service mode*, les filtres des codes de
triche et une grille de sélection de personnage, l'étagère une salle de bornes
à la couleur de chaque série, l'accueil un tableau des meilleurs scores, l'ajout
un « insert coin » avec un tableau de dix lignes comme une table des records.
Les lignes de balayage restent **derrière** le contenu : les cartes ne sont
jamais rayées.

## Pour l'intégrer à l'application

- Porter les variables (`--crt*`, `--ink*`, `--ctl`, `--mag`, `--cyan`,
  `--yel`) dans `client/src/templates/arcade/tokens.css`, avec une échelle
  `--viz-1…5` en cyan, et vérifier avec `check-contrast.mjs`.
- Le pupitre devient un nouveau `nav` dans `config.js` (*panel*), branché sur
  `NAV_GROUPS` ; la croix appelle les mêmes actions que les flèches du
  `Binder`, et `seek=missing` pour ▲ ▼.
- Remplacer `pixelWipe()` par une classe de feuille (`tpl-leaf-*`) pilotée par
  le modèle, en gardant le repli sans mouvement.
- Lire les vrais compteurs dans `GET /api/board`, la carte des pages dans
  `pageMap` / `pageStats`, et passer l'ajout par `useCollectionMutations()`.
- Faire générer le sprite d'icônes au build plutôt qu'au démarrage.
- Prévoir un thème clair : la maquette n'a que le sombre, natif d'une borne.
