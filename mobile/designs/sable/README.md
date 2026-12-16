# Kibôtos · Sable — « Les dunes »

## Le concept

Un désert en pleine lumière, où **la lumière et l'ombre sont la grammaire de l'interface** :
ce qui est *choisi* est à l'ombre (indigo), ce qui *ajoute* est le soleil (terre cuite).
La collection devient un observatoire de grès : un cadran solaire pour se déplacer, une
tablette taillée pour ranger, la course du soleil pour mesurer l'avancement.

## Le menu : le cadran solaire

Un demi-cadran de pierre posé sur l'horizon, au bas de l'écran, à portée de pouce.

- **Douze heures, douze destinations** : I Accueil, II Mes séries, III Classeur, IV Mes cartes,
  V Doublons, VI Favoris, VII Inventaire, VIII Échanges, IX Historique, X Catalogue des séries,
  XI Importer / sauvegarder, XII Fonctionnalités.
- **L'ombre du style est fixe, à midi**, et se termine par le rond du *nodus*, comme sur les
  vrais cadrans. **Le geste : faire tourner le plateau au pouce.** L'heure qui passe sous
  l'ombre est l'écran où l'on va ; on relâche, le plateau s'enclenche sur l'heure (cran de
  30°) et l'on y est. Le nom complet s'affiche en grand au-dessus pendant qu'on tourne.
- Replié, le cadran montre déjà les icônes des heures voisines et l'ombre posée sur l'écran
  courant. Le toucher l'ouvre (il **se lève comme le soleil**) ; le faire tourner directement
  l'ouvre aussi. On peut aussi toucher une heure visible.
- **Le soleil, au moyeu**, est l'action principale : *Ajouter des cartes*. Il est là où il
  serait vraiment : au sud, derrière le style, d'où l'ombre monte vers l'heure.
- Ouvert, la page s'éblouit (voile de sable clair, flou). Échap, le voile ou × referment.
  Clavier : ← → font tourner, Entrée y va. Les heures VII, IX, X, XI, XII annoncent qu'elles
  arrivent avec l'application ; Doublons et Favoris mènent à Mes cartes filtrée.

## Le classeur : la tablette de grès

- Une tablette de grès rosé, litée (fines strates sédimentaires), au linteau gravé
  « Page N sur 16 · cartes a à b ». Neuf **niches** taillées, ombre portée en haut à gauche.
- **Pochette vide** : une niche au numéro **gravé** dans la pierre (relief clair dessous,
  ombre dessus), le nom en italique, et **un peu de sable déposé au fond** par le vent.
  Les trois niches sans carte de la page 16 sont **murées**.
- **Tourner la page = le vent** : la page se dissout en grains (filtre SVG de déplacement
  sur un bruit fin, front d'érosion qui avance depuis le côté d'où souffle le vent, et une
  traînée de grains sur un canevas), puis la nouvelle page se dépose. 760 ms. Balayage du
  doigt, flèches posées sur l'horizon de part et d'autre du cadran, ← → au clavier ;
  l'adresse suit (`#/classeur/N`).
- **Page complète = un sceau solaire frappé** : un médaillon d'argile cuite (« COMPLÈTE ·
  PLEIN SOLEIL ») qui s'abat sur le coin du linteau avec une bouffée de poussière, et la
  tablette prend un liseré doré.
- **Réglages = retourner la tablette** : elle pivote et montre son revers, gravé :
  « Marquer les pages complètes », la **carte des pages** (16 cases dont le sable monte
  jusqu'à la part garnie, sceau sur les complètes : *7 complètes · 8 incomplètes · 1 vide*,
  un toucher y mène) et « Aller à la prochaine manquante » (la niche visée pulse).
- Sous la tablette, le **socle** : « 8/9 pochettes garnies », et les numéros manquants de la
  page en petits creux qui mènent à leur fiche.

## Les filtres : les strates

Le bouton à trois bandes de sable ouvre une **coupe de dune** qui monte du bas, couche après
couche (chaque strate se dépose avec un léger retard). Bords supérieurs en crêtes de dune ;
plus on descend, plus le sable est ancien et foncé :
*Montrer* (Toutes / Possédées / Manquantes / En double, avec leurs comptes), *Trier par*
(numéro, valeur, quantité, date, et le sens), *Liste de favoris*. Les choix sont des galets ;
le galet choisi passe **à l'ombre**. La grille reste visible au-dessus et se met à jour en
direct ; une pastille dit combien de strates sont actives ; un résumé en italique rappelle
le tri. Recherche par nom (sans accents) ou numéro (« 51 », « 051 », « 51/103 »).

## Palette (contrastes mesurés, WCAG)

| Couple | Rapport |
|---|---|
| encre `#2A1C12` / sable `#F4ECDF` | 14,07 |
| encre-2 `#5E4838` / sable · / dune `#E4D3B8` · / strate profonde `#DCC39D` | 7,28 · 5,82 · 5,01 |
| encre-3 `#7A5F48` / sable (texte secondaire, points de page) | 5,03 |
| terre `#A8441D` / sable (valeur, liens) | 5,10 |
| `#FFF5EA` / terre (soleil, « Valider », badges ×N) | 5,56 |
| sable / indigo `#1E2759` (choisi, nodus, barres du graphique) | 12,02 |
| gravé `#4E2410` / grès `#DDB38C` · / niche vide `#C29069` | 6,88 · 4,73 |
| relief `#FBE6C8` / argile du sceau `#A2401B` | 5,25 |
| bord de contrôle `#8A6C50` / sable | 4,13 |
| bord de galet `#6E543E` / strate profonde · / strate claire | 4,11 · 5,52 |
| bord de case `#6A3E24` / grès | 3,55 |
| contour du point « page complète » `#8A5A14` / sable | 5,04 |
| pigments des stèles : encre et accent sur les deux bouts du dégradé | encre ≥ 4,59 ; accent ≥ 4,42 (le plus faible : cuivre et corail, sur le haut du dégradé) |

L'ocre `#C98B2E` (2,48) n'est jamais porteur d'information seul : il est cerné ou décoratif.
Le fond des niches est le plus sombre en haut (3,70) ; le numéro gravé est posé au centre,
où le fond dépasse 4,7.

**Les couleurs de classeur** (`series[].theme`) sont broyées en **pigments du désert** :
lapis-lazuli (océan), turquoise pâle (glace), cuivre, malachite (forêt), indigo de nuit,
orpiment (soleil), cinabre (écarlate), porphyre (améthyste), terre de Sienne (corail),
garance (rose), schiste (ardoise), terre d'ombre (classique). Chaque série reste
reconnaissable à sa couleur.

## Typographie

- **Syne** (variable, 400–800) : tout le texte d'interface, titres en 800 très serré.
  Ses chiffres sont en bas de casse par défaut (« 351 » se lisait « 35ı ») : la page force
  `font-variant-numeric: lining-nums` partout.
- **Instrument Serif** (droit et italique) : les grands chiffres éditoriaux (75 %, 8/9,
  pourcentages des stèles), les gloses en italique, les noms d'heures du cadran.
- Le mot-symbole : « Kibôtos » en Syne 800, l'**ô** en terre cuite (le soleil) coiffé d'un
  accent circonflexe devenu **style de cadran** indigo, avec son ombre. Dessous, l'inscription
  **ΚΙΒΩΤΟΣ** gravée à la main en SVG (aucune police grecque).

## Icônes

Pétroglyphes sur une grille de 24 : traits de 1,8 aux bouts ronds, **points piquetés** pleins
(comme une gravure rupestre faite au percuteur). Spirale (accueil), trois stèles (séries),
tablette à neuf points (classeur), cartes et losange, soleil, jumeaux (doublons), cœur pointé,
encoches de comptage (inventaire), sablier (historique), carrière (catalogue), amphore
(importer), rose des vents (fonctionnalités), strates (filtres), tablette qui se retourne
(réglages), niche (prochaine manquante), vent, gnomon. Le compte d'exemplaires d'une fiche est
écrit **en encoches** (IIII barrées par cinq).

## Mouvement

Cadran qui se lève (560 ms) et plateau qui suit le doigt puis s'enclenche ; rayons du soleil
qui tournent lentement ; page emportée par le vent ; tablette qui se retourne (750 ms) ;
sceau qui s'abat avec une bouffée de grains ; strates qui se déposent ; écrans qui arrivent
comme un **mirage** (léger flou de chaleur qui se résorbe) ; barres du graphique qui montent.
Avec `prefers-reduced-motion: reduce`, tout devient instantané (pas de vent, pas de grains,
pas de rotation animée).

## Les écrans

- `#/accueil` : la **course du soleil** (arc de l'aube au couchant, le soleil posé à 75 %),
  106 / 141 cartes différentes, puis exemplaires 351, valeur 98,24 €, cartes en double 84,
  exemplaires en trop 245, manquantes 35, en un seul exemplaire 22, chacun avec sa glose ;
  trois pièces (la plus chère, la plus répétée, la dernière arrivée) ; la répartition par
  nombre d'exemplaires (une seule teinte, chaque barre porte sa valeur) ; le mode d'emploi
  du cadran.
- `#/series` : **le mur des stèles**, cintrées, posées sur des corniches, chacune à son
  pigment, avec code, nom, surnom, progression, « ×2 », et un sceau si la série est finie.
- `#/carte/N` : la carte **debout dans le désert** au soleil couchant, son ombre longue
  couchée sur le sable ; registre à points de conduite ; « Ajouter un exemplaire », « Favori »
  et les trois listes, en mémoire.
- `#/ajout` : champ « 51/103, 51 ou un nom » avec suggestions (Entrée prend la première),
  lot de 10 lignes au plus (jauge de dix encoches), **la dernière saisie remonte en tête**,
  + / − par ligne, « Valider le lot » ajoute en mémoire et frappe le sceau.

## Ce qui le rend unique

Un menu qui est un **instrument** (on ne choisit pas dans une liste, on tourne une pierre et
l'ombre désigne), douze heures pour douze destinations, et une grammaire tenue partout :
l'ombre choisit, le soleil ajoute, le vent tourne les pages, le sceau célèbre, le sable
remplit les creux (niches vides, jauges de la carte des pages).

## Pour l'intégrer à l'application

- Brancher le cadran sur `NAV_GROUPS` (les douze heures existent déjà) et le rendre propre à
  un modèle d'affichage (`templates/sable/`), avec la rotation dans `config.js` (`motion`).
- Remplacer les données en mémoire par `GET /api/board`, `GET /api/series/:id/binder`
  (`pageMap`, `pageStats`, `seek=missing`) et `useCollectionMutations()`.
- Mettre les filtres et le tri dans l'adresse (`useQueryState`), comme le reste de l'app.
- Prévoir la double page et le mode transparent du classeur, absents de la maquette.
- Mesurer le filtre de vent sur un téléphone modeste (filtre SVG appliqué au DOM) et prévoir
  un repli plus léger si besoin.
