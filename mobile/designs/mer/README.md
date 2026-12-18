# Kibôtos · « Le grand large » — design mer

## Le concept

Kibôtos, c'est l'arche : l'application devient une **colonne d'eau**, et chaque
écran vit à sa profondeur. L'accueil est **en surface** (0 m, lagon clair et
caustiques), Mes séries sur **le récif** (−12 m), Mes cartes en **pleine eau**
(−40 m) et le classeur **dans les abysses** (−200 m), derrière un hublot de
bronze. Changer d'écran, c'est **plonger ou remonter** : la mer change de couleur
(propriétés CSS enregistrées, donc animées), la sonde de l'en-tête compte les
mètres, des bulles montent si l'on descend et retombent si l'on remonte.

## Le menu : la marée

- **Repliée** : une vague vivante (deux houles SVG et une ligne d'écume) au bas de
  l'écran. À gauche, la poignée « Tirer la marée » rappelle où l'on est
  (« Ici : Le récif · −12 m ») ; à droite flotte la **bouée de sauvetage** —
  un anneau corail à quatre quartiers blancs en diagonale, l'eau au centre et le
  « + » dedans : l'action principale, *Ajouter des cartes*, toujours
  à un geste du pouce.
- **Le geste** : on **tire la vague vers le haut** ; l'eau suit le doigt en temps
  réel et le voile s'épaissit avec elle ; relâchée au-delà d'un quart (ou d'un
  coup sec), la marée monte. Un simple toucher marche aussi. Pour la redescendre :
  tirer la crête vers le bas, le bouton aux vagues descendantes, le voile, ou Échap.
- **Marée haute** : la bouée chevauche la crête, puis viennent
  **« Les fonds »** — Accueil, Mes séries, Mes cartes, Classeur — rangés **en
  escalier, à leur profondeur**, reliés par une ligne de sonde pointillée, en bulles
  de plus en plus bleues et lumineuses ; « vous êtes ici » marque la position.
  Plus bas, **« Plus au large »** : Doublons, Favoris, Inventaire, Échanges,
  Historique, Catalogue des séries, Importer / sauvegarder, Fonctionnalités
  (une bulle d'information dit qu'ils ne sont pas dans la maquette).
  Chaque destination **remonte comme une bouée**, avec un léger rebond décalé.
- Tout tient dans les deux tiers bas de l'écran : utilisable d'une main.

## Le classeur : le hublot

- Une **vitre d'aquarium** sertie d'un **cadre de bronze riveté** ; deux couches
  de **caustiques** (texture calculée une fois sur un canvas, tuilable) ondulent
  sur la vitre et un reflet oblique la traverse.
- **Pochette vide** = **sable ridé** (rides de courant dessinées en SVG), avec le
  numéro gravé en DM Serif et le nom ; les caustiques jouent sur le sable comme sur
  un vrai fond. Les pochettes hors catalogue (page 16) restent sombres.
- **Tourner la page** = **une vague qui balaie la vitre** : un front d'écume
  ondulé traverse le hublot (polygone `clip-path` recalculé à chaque image, deux
  lignes d'écume, un lavis et des bulles) et découvre la nouvelle page derrière lui.
  Boutons de bronze, balayage du doigt, flèches ← → ; l'adresse suit
  (`#/classeur/N`). Désactivé si le système demande moins de mouvement.
- **Page complète** = **une perle près de sa coquille** : une coquille
  Saint-Jacques nacrée, vue de face (côtes rayonnantes, oreillettes), éclot au
  sommet du hublot et la perle vient rouler au creux, à côté de la charnière ; le cadre passe du bronze à la **nacre**, et « page complète »
  s'écrit sous la vitre avec une petite perle.
- **Réglages** (icône gouvernail) : une feuille « poste de pilotage » à liseré de
  bronze. L'interrupteur **« Marquer les pages complètes »** (son curseur est une
  perle qui glisse dans un sillon d'eau), la **carte des pages** — 16 cases où l'eau monte à hauteur des pochettes
  garnies, une perle sur les complètes, du sable pour la vide, « 7 complètes ·
  8 incomplètes · 1 vide » — et **« Aller à la prochaine manquante »**, qui plonge
  vers la page et fait luire ses pochettes vides.

## Les filtres : le sonar

Un bouton sonar (qui « pingue ») à côté de la recherche ouvre un **dôme de sonar**
au bas de l'écran : la grille reste visible au-dessus et se met à jour en direct.
Anneaux concentriques, faisceau qui balaie, et une **onde qui part** à chaque
réglage, avec le nombre d'échos (« 84 cartes trouvées »).

- **Profondeur** (le filtre) : une ligne de sonde à quatre paliers — Toutes,
  Possédées, En double, Manquantes — avec leur compte ; un plomb corail marque le
  palier choisi.
- **Cap** (le tri) : une **rose des vents** — N numéro, E valeur, S quantité,
  O date ; l'aiguille pivote avec un rebond de boussole.
- **Sens** : marée montante (croissant) ou descendante (décroissant).
- **Listes de favoris** en bancs défilants. Les filtres se combinent à la
  recherche (nom ou numéro, « 51 », « 51/103 »).

## Palette et contrastes mesurés

Couleurs : écume `#F3FBF9`, encre `#062B40`, lagon `#BDEDE7`, turquoise `#2AA6B4`,
récif `#0F7390`, pleine eau `#0B5A7E`, abysse `#042342`, fosse `#020B1C`,
corail `#FF7A62` (l'action), sable `#DCC9A0`, nacre `#F6EEE6`, bronze
`#D2B07A → #4E3719`, bioluminescence `#7EF0E2`. Chaque zone fixe son encre
(`body[data-zone]`). Mesures WCAG (sur le point le plus défavorable du dégradé) :

| Où | Couple | Rapport |
|---|---|---|
| Surface | encre `#062B40` / bas du lagon `#86DAD4` | 9,10 |
| Surface | encre-2 `#245166` / `#86DAD4` | 5,32 |
| Surface | bord de contrôle `#2C6E86` / `#86DAD4` | 3,53 |
| Relevé | encre / papier `#F7F3E6` · légende `#3F5F70` | 13,25 · 6,14 |
| Graphique | barres `#0B5A7E` · valeurs `#062B40` sur panneau `#E3F7F5` | 6,80 · 13,23 |
| Récif | écume / haut `#0D6A87` · encre-2 `#D8EFF3` · bord `#A9DCE6` | 5,83 · 5,12 · 4,10 |
| Pleine eau | écume / `#0A5677` · encre-2 `#C9E6EE` · bord `#8FCAD8` | 7,65 · 6,14 · 4,45 |
| Abysses | écume / `#05233F` · encre-2 `#9FC7D6` · bord `#6FA9BD` | 14,44 · 8,81 · 6,13 |
| Hublot | numéro `#4A3A1E` sur sable (clair · foncé) | 7,29 · 4,71 |
| Hublot | « ×N » `#062B40` sur bulle `#DDF3F2` · flèche sur bronze | 12,73 · 6,86 |
| Carte des pages | chiffre sur l'eau `#0E6A86` · bord de case `#6FA9BD` | 5,56 · 5,25 |
| Marée | écume sur la vague `#0E6F8C` · lieu `#D7EEF3` | 5,44 · 4,74 |
| Marée haute | texte / `#0D6A8A` · lieu `#D2ECF1` · icône en bulle | 5,80 · 4,94 · 8,73 |
| Sonar | texte · étiquettes `#9FC7D6` · bords de pastille | 16,84 · 10,27 · 4,08 |
| Action | encre `#062B40` sur corail `#FF7A62` | 5,75 |
| Ajout | indice `#557A8C` / blanc · bord du champ `#2C6E86` | 4,62 · 5,70 |

Les couvertures de séries gardent les couples encre / dégradé de `binderThemes`,
déjà mesurés par l'application.

## Typographie

- **DM Serif Display** (titres, grands chiffres, numéros gravés dans le sable,
  noms sur les dos ; l'italique pour les surnoms) : une capitale de proue, comme le
  nom peint sur une coque.
- **Sora** variable (interface) : ronde et technique, l'écriture des instruments.
  Petites capitales espacées pour les repères (« LE RÉCIF · −12 M »), chiffres
  tabulaires pour la sonde.
- Mot-symbole : *Kibôtos* en DM Serif, l'accent circonflexe remplacé par une
  **petite vague corail** qui se recourbe.

## Grammaire des icônes

Trait de 1,8, extrémités rondes, **aucun angle vif** : chaque icône est une courbe
qu'aurait tracée l'eau, souvent terminée par une goutte. Surface (vague et bouée),
récif (dos ondulants), hublot riveté, cartes à la vague, coquille Saint-Jacques
(favoris), nautile (historique), bouteille à la mer (importer / sauvegarder),
carte marine (catalogue), phare (fonctionnalités), courants croisés (échanges),
gouvernail (réglages), sonar (filtres), sonde à plomb (profondeur), marées
montante et descendante (tri, menu).

## Le mouvement

- Plongée entre écrans : couleur de la mer animée, contenu qui monte ou descend,
  bulles, sonde qui compte (≈ 0,8 s).
- Houle continue de la vague du menu, bouée qui dodeline, fanion au vent.
- Marée qui suit le doigt, destinations qui remontent en rebondissant.
- Dos des classeurs qui **ondulent comme des laminaires** ; trésors de l'accueil
  qui flottent ; niveau d'eau de l'échelle de marée qui clapote.
- Vague qui tourne la page ; coquille qui s'ouvre ; pochettes qui luisent.
- Dans le filet d'ajout, **la dernière prise remonte en tête** comme une bulle
  (animation FLIP), les autres lignes glissent pour lui faire place ; à la
  validation, le filet est hissé.
- `prefers-reduced-motion: reduce` : tout se fige, les pages changent sans vague.

## Les autres écrans

- **Accueil** : la progression lue sur une **échelle de marée** (75 %, l'eau
  monte à 106 sur 141) ; **« Le relevé »**, les compteurs sur papier de carte
  marine à bordure graduée et isobathes ; trois **trésors remontés** (la plus
  chère, la plus répétée, la dernière arrivée) ; **« Le sondage »**, la répartition
  par nombre d'exemplaires en **sondes qui pendent sous la surface**, une seule
  teinte, chaque valeur écrite ; un raccourci vers la prochaine pochette vide.
- **Mes séries** : six **dos de classeurs** debout sur un banc de sable, à la
  couleur de leur série, avec code, « ×N », nom et surnom, jauge et pourcentage ;
  toucher un dos le sort de l'étagère et ouvre sa **couverture** en dessous.
- **Fiche** : la carte flotte dans un rai de lumière, intacte (63 × 88) ; un
  **cartel** de musée (numéro, rareté, illustrateur, valeur, exemplaires en
  bulles, arrivée, listes de favoris) ; « Ajouter un exemplaire » et « Favori ».
- **Ajout** : à la surface ; le champ accepte « 51/103 », « 51 » ou un nom, avec
  suggestions au clavier ; le **filet** porte une ralingue de dix flotteurs (dix
  lignes au plus) ; « Pêcher une manquante » propose les manquantes ; « Valider le
  lot » met à jour les compteurs en mémoire.

## Ce qui le rend unique

La profondeur n'est pas un décor : elle **range** l'application (le menu est une
coupe de l'océan où chaque destination est à sa cote), elle **colore** chaque
écran, et elle **raconte** la navigation (on plonge vers le classeur, on remonte à
l'accueil). Le menu se tire comme une marée ; la page se tourne par une vague ; la
complétude se célèbre par une perle ; les filtres se règlent au sonar et à la rose
des vents.

## Pour l'intégrer à l'application

- Porter les jetons de zone (`body[data-zone]`) dans `templates/mer/tokens.css`,
  et la marée comme nouvelle valeur de `nav` dans `config.js`.
- Brancher les écrans sur `/api/board`, `/api/series/:id/binder` (dont `pageMap`
  et `pageStats`, déjà calculés côté serveur) et `useCollectionMutations()`.
- Reprendre la vague de page dans `leafClass()` de `Binder.jsx` en variante du
  modèle ; garder la feuille de réglages et la carte des pages telles quelles.
- Gérer les classeurs 4 × 3 (série NEO) et la double page sur tablette, que la
  maquette n'aborde pas ; donner une vraie destination aux entrées « Plus au large ».
- Vérifier la vague de page (calcul par image) sur téléphones modestes ; prévoir
  un repli plus léger si besoin.
