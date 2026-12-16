# Kibôtos · La forge (thème feu)

## Le concept

La collection se travaille comme du métal : ce qu'on possède est **frappé**, ce
qui manque est une **empreinte froide**, et la chaleur mesure le nombre
d'exemplaires. Charbon, cendre et fer noirci portent l'interface. La seule
lumière vient de la braise, toujours depuis le coin du pouce, où vit le menu.

## Le menu : la forge et son éventail de lames

- Fermé, il n'en reste qu'un **foyer** : un charbon octogonal incandescent, dans
  le coin bas côté pouce. Une lueur respire autour de lui.
- **Toucher le foyer** : six lames de flamme facettées jaillissent en éventail,
  l'une après l'autre. Chacune porte une plaque de fer à son nom : Atelier,
  Accueil, Mes séries, **Ajouter des cartes**, Classeur, Mes cartes.
  « Ajouter » est la lame la plus large et la plus blanche, posée au milieu de
  l'arc, sur une plaque d'or en fusion.
- **Le geste** : on presse le foyer, on glisse le pouce vers une lame sans le
  lever, et on relâche. C'est un menu « à marquer » : seule compte la direction,
  pas la distance, donc on n'a jamais besoin d'atteindre la plaque.
- Les plaques montent à pas fixe sur une ellipse centrée sur le foyer. Elles ne
  se chevauchent jamais, et les lames s'ouvrent de l'horizontale à la verticale.
- **L'Atelier** (lame froide, rouge sombre) fait retomber les flammes et sort
  le **râtelier** : des barres de fer, chauffées au bout, pour les huit entrées
  secondaires. Doublons et Favoris filtrent réellement Mes cartes. La dernière
  barre, **« Foyer à gauche / à droite »**, retourne toute l'interface : le foyer,
  l'éventail, la lueur, le pyromètre et la barre d'actions.
- Le foyer change d'icône selon l'état (flamme / fermer / retour). Échap ferme
  la forge ; tout est atteignable au clavier.

## Le classeur

- **Cadre de fer forgé** martelé et riveté. Un bandeau gravé (« PAGE 04 »)
  donne le compte de la page (« 8 / 9 garnies »).
- **Pochette pleine** : l'image de la carte, avec un reflet de chaleur, et un
  écrou hexagonal « ×N » si la carte est en plusieurs exemplaires.
- **Pochette vide** : le contour d'une **braise refroidie** (tirets
  irréguliers, rougeoiement lent), avec le numéro en grand et le nom. Les
  emplacements hors série (page 16) sont du fer hachuré, sans braise.
- **Tourner la page** : un **bord incandescent** traverse la page. Derrière
  lui, la nouvelle page apparaît encore chaude (teinte sépia qui refroidit) ;
  devant lui, l'ancienne roussit, et des étincelles s'en détachent. Flèches du
  clavier, balayage du doigt, grands boutons ‹ › ; l'adresse suit
  (`#/classeur/N`).
- **Page complète** : une **marque frappée au fer** tombe sur le bandeau
  (« COMPLÈTE », plaque hexagonale), éclate de blanc puis rougeoie doucement.
  La grille de la page prend un liseré chaud.
- **Réglages** : le bouton « Page N sur 16 » (ou l'icône en haut) ouvre une
  feuille de fer. On y trouve le levier « Marquer les pages complètes », puis la
  **carte des pages** : 16 **creusets** dont le métal en fusion monte selon le
  remplissage. Une page complète est chauffée à blanc, une page vide est
  pointillée. Suivent le résumé « 7 complètes · 8 incomplètes · 1 vide » et
  « Aller à la prochaine manquante » (avec la carte visée).
- Sous le cadre, un **fil de 16 pages** montre d'un coup d'œil ce qui est
  complet, avec la plage « Cartes 028 à 036 ».

## Les filtres : le pyromètre

- Dans Mes cartes, un **rail de chaleur** donne Toutes · Manquantes ·
  Possédées · En double, avec leurs effectifs. Une perle chauffée à blanc glisse
  sur une ligne qui va du froid au blanc.
- Le bouton **Chaleur** ouvre le **pyromètre**, un panneau de fer chaud côté
  pouce. **La grille reste visible** sur une colonne et se met à jour en direct.
- Le pyromètre est un **thermomètre de 0 à 7+ exemplaires** : chaque
  graduation est un interrupteur, de la cendre bleutée (« Aucun ») au blanc
  (« ×7+ »), avec son effectif. Il sert à la fois d'histogramme et de filtre
  libre (« Chaleur sur mesure »). Les quatre préréglages, le tri (numéro,
  valeur, quantité, date, et l'ordre) et la liste de favoris complètent le
  panneau.
- La recherche accepte un nom (sans accents) ou un numéro (« 51 », « 051 »,
  « 51/103 »).

## Palette et contrastes mesurés (WCAG 2)

| Rôle | Couleur | Sur charbon `#120c0a` | Sur fer `#2a1f1a` |
|---|---|---|---|
| texte | `#fbeee2` | 17,0:1 | 14,1:1 |
| texte secondaire | `#cdb6a5` | 10,0:1 | 8,3:1 |
| texte discret | `#ad9584` | 6,8:1 | 5,7:1 |
| braise (titres, icônes) | `#ff7a1f` | 7,4:1 | 6,2:1 |
| or en fusion | `#ffc24a` | 12,1:1 | 10,0:1 |
| numéro froid | `#d8a690` | 9,0:1 (sur pochette `#17100d` : 8,8:1) | — |
| froid (manquantes) | `#8fa3b3` | 7,4:1 | 6,2:1 |
| bord de contrôle | `#8a6c5b` | 4,0:1 (sur cendre `#1d1512` : 3,75:1) | 3,3:1 |
| contour de braise froide | `#b0583a` | 4,0:1 (sur pochette : 3,85:1) | 3,3:1 |
| barres du graphique | `#ff8a2a` | 8,2:1 | 6,8:1 |

- Encre `#1a0d05` sur or `#ffc24a` : 11,8:1 ; sur `#ff9a2e` : 9,0:1 (boutons en
  fusion, plaque « Ajouter », lingot de valeur).
- Marque « Complète » : `#fff2d0` sur `#c2281b` 5,2:1, sur `#8f1d14` 8,0:1.
- Échelle du pyromètre sur le panneau `#241a15`, toutes au-dessus de 3:1 (ce
  sont des indicateurs) : 6,5 · 4,3 · 5,4 · 6,5 · 7,9 · 9,5 · 11,7 · 15,0.
- Texte des barres de l'atelier au plus chaud (`#c2401a`) : 4,6:1.
- Dos des classeurs : couleurs `binderThemes` réinterprétées en métal (brossé,
  reflet, ombre) ; encre sur la teinte la plus claire de 4,6:1 (cuivre) à
  12,0:1 (nuit).
- Le bouton de page désactivé reste volontairement sous 3:1 : un contrôle
  désactivé n'y est pas tenu.

## Typographie

- **Big Shoulders Display** (principale) : condensée, industrielle, comme des
  lettres frappées au poinçon. Elle sert au mot-symbole KIBÔTOS (dégradé
  blanc, or, braise, rouge), aux titres, aux chiffres, aux plaques et aux
  numéros de cartes.
- **Red Hat Display** (interface) : libellés, textes, champs (16 à 18 px, donc
  sans zoom iOS), italique pour les surnoms de séries.
- Sous-ensembles latins seulement, copiés dans `fonts/`.

## Grammaire des icônes

Uniquement des **segments droits**, angles en onglet, trait de 2 px, et
**une facette pleine par icône**, comme un biseau ciselé. On trouve le four
(accueil), les lingots empilés (séries), le cadre 3 × 3 (classeur), le marteau
étincelant (ajouter), l'enclume (atelier), le cœur à facettes (favori), la
lentille hexagonale (recherche), le thermomètre (chaleur) et des pointes de
flèche forgées pour tourner les pages. Les attributs de trait sont posés dans
les `<symbol>`, car les styles ne traversent pas `<use>`.

## Mouvement

- **Lames** : elles jaillissent en 560 ms, décalées de 45 ms chacune, puis
  lèchent sans fin, chacune à son rythme. Des étincelles montent du foyer. En
  passant à l'atelier, les lames retombent.
- **Page** : bord incandescent, roussi et étincelles en 580 ms ; la page
  arrivée refroidit en 1,1 s.
- **Marque** : chute et éclat en 720 ms, puis rougeoiement continu.
- **Ajout** : la carte saisie remonte en tête « en fusion », bord blanc, puis
  refroidit en 1,6 s. Le texte reste lisible tout du long.
- **Accueil** : bulles dans le creuset.
- `prefers-reduced-motion: reduce` coupe tout : pas d'étincelles, pas de bord
  incandescent, et la page change d'un coup.

## Les écrans

- **Accueil** : le **creuset** rempli à 75 %, puis 106 / 141 cartes
  différentes. Les compteurs sont des **lingots** : 351 exemplaires, 84 cartes
  en double (22 en un seul exemplaire), 245 exemplaires en trop, 35 manquantes,
  et le lingot d'or de la valeur, 98,24 €. Suivent les pièces de la forge (la
  plus chère, la plus répétée, la dernière arrivée) et le graphique
  « Par nombre d'exemplaires », d'une seule teinte, chaque barre portant sa
  valeur.
- **Mes séries** : une **pile** de classeurs couchés, vus par le dos, sur une
  étagère de fer. L'épaisseur suit le nombre de cartes de la série. Chaque dos
  porte son code, son nom, son surnom, sa progression, « ×N » et la marque
  « Complète ».
- **Fiche** : la carte posée sur une **enclume**, dans un halo de chaleur
  (63 × 88, jamais déformée). On y trouve « Ajouter un exemplaire », « Favori »,
  les trois listes et des lingots pour les exemplaires.
- **Ajout** : le **creuset** en lot de 10 lignes, avec une jauge de 10 crans,
  des suggestions (Entrée prend la première), + et − par ligne (− à 1 retire la
  ligne) et « Valider le lot ». Tout reste en mémoire et met à jour les autres
  écrans. Vide, l'écran propose les dernières arrivées en un toucher.

## Ce qui le rend unique

- Le menu est un **objet de feu à geste** : on presse, on glisse, on relâche.
  Le même foyer passe de la main droite à la main gauche et retourne toute
  l'interface avec lui.
- La chaleur est **une mesure, pas un décor** : nombre d'exemplaires,
  remplissage des pages, progression. Le froid signale toujours ce qui manque.
- La page ne se tourne pas : **elle brûle** d'un bord à l'autre.

## Pour l'intégrer à l'application

- Porter la palette et les durées dans `client/src/templates/forge/tokens.css`
  et `config.js` (nouveau modèle), puis passer `check-contrast.mjs`.
- Remplacer la barre latérale, le rail et les onglets par le foyer sur
  téléphone, en gardant `NAV_GROUPS` comme source. Le râtelier reprendrait les
  groupes « Suivre et échanger » et « Catalogue et outils ».
- Brancher le pyromètre sur `useQueryState`. Ses graduations 0 à 7+ demandent
  au serveur un filtre par plage de quantité, au-delà des quatre portées
  actuelles.
- Faire de la carte des pages un rendu de `pageMap` / `pageStats`, et du bord
  incandescent une variante de `leafClass()`. La double page n'est pas traitée
  ici : le modèle est pensé téléphone.
- Écritures réelles via `useCollectionMutations()` (ajout, favoris).
