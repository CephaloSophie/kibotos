# Kibôtos · Craft — « l'atelier papier »

## Le concept

Kibôtos devient un **carnet de collection cousu main**, posé sur un établi de kraft : pages crème à
points, reliure piquée au fil rouge, rubans de masquage, coins photo, tampons encreurs. Tout ce qui
bouge se comporte comme du papier : les intercalaires se tirent, la page se courbe sous le doigt, la
page complète reçoit un coup de tampon, les filtres se décollent d'une planche d'autocollants.

## Le menu : les onglets du carnet

- **Intercalaires sur la tranche, côté pouce.** Le carnet laisse une gouttière de kraft à droite ;
  quatre onglets de papier teinté (Accueil corail, Séries moutarde, Classeur sauge, Cartes ciel) et
  un onglet de carton gris (Sommaire) en dépassent, dans la moitié basse de l'écran. L'onglet de la
  section ouverte est tiré hors du carnet et prend la couleur de la page.
- **Le geste :** toucher un onglet ouvre la section (trois feuillets défilent, le carnet « s'ouvre à
  l'intercalaire ») ; **tirer un onglet vers l'intérieur** de l'écran (≥ 28 px) déplie le
  **sommaire** : un intercalaire de carton qui glisse par-dessus la page. En haut, les entrées
  secondaires en étiquettes tapées à la machine, groupées (Ma collection, Suivre et échanger,
  Catalogue et outils) ; en bas, sous le pouce, les quatre grands intercalaires en éventail et le
  bouton « Ajouter des cartes ». Un onglet « Refermer » dépasse à gauche.
- **L'action principale** est la **pochette d'angle** collée au coin bas-droit du carnet, d'où
  dépassent deux cartes : on la touche, la pochette (fenêtre d'ajout) monte de l'écran.
- **Main gauche :** un interrupteur du sommaire bascule tout le carnet en miroir (onglets, pochette,
  reliure) et s'en souvient.

## Le classeur

- **Page de scrapbook** en canson teinté de la couleur de la série (océan → gris-bleu pâle), 3 × 3.
- **Carte possédée :** montée aux **quatre coins photo** ; « ×N » sur une **gommette ronde de
  brocante**.
- **Pochette vide :** contour **pointillé au crayon**, le **numéro écrit à la main** (Caveat) et, en
  option, le nom au crayon.
- **Tourner la page :** le **coin bas-droit se décolle et se replie** : la pliure est la médiatrice
  entre le coin et le point où il est tiré, le rabat montre le dos du papier avec son ombrage, et une
  ombre tombe sur la page suivante. Au doigt, le coin **suit le geste** (relâché avant 28 %, il
  retombe) ; aux flèches et au clavier, l'animation dure 0,7 s. L'adresse suit (`#/classeur/N`).
- **Page complète :** un **coup de tampon « COMPLÈTE »** daté, encre rouge, double cadre, encre qui
  bave et manque par endroits (filtre SVG), frappé à l'arrivée sur la page.
- **Réglages :** une **fiche bristol** lignée à marge rouge qui monte du bas : cases cochées au stylo
  rouge (« Marquer les pages complètes », « Écrire le nom des manquantes »), **carte des pages** (16
  vignettes : numéro, mini-plan 3 × 3 des pochettes garnies, jauge, pastille ✓ des complètes ;
  « 7 complètes · 8 incomplètes · 1 vide ») et « Aller à la prochaine manquante ». Le même raccourci
  est sous le classeur, à portée de pouce.

## Les filtres

- **Guirlande d'étiquettes à ficelle** au-dessus de la grille : Toutes / Possédées / Manquantes /
  En double, avec leur compte ; l'étiquette choisie devient blanche et se balance.
- **Planche d'autocollants** (« Trier · filtrer ») : une feuille basse, **non modale**, qui ne monte
  qu'à mi-écran ; la page remonte d'elle-même pour que la grille reste visible et se mette à jour
  sous les yeux. Choisir un autocollant le **décolle** : il laisse son emplacement prédécoupé
  (« collée ↑ ») et réapparaît **collé** au-dessus de la grille. Trois groupes : afficher, trier par
  (numéro, valeur, quantité, date, et le sens), listes de favoris.
- **Carte manquante** dans la grille : l'image passe **sous un papier calque** scotché, « à trouver ».
- Recherche par nom ou numéro (`51`, `051`, `51/103`).

## Palette — contrastes mesurés (WCAG, `contrast.mjs`)

| Couleur | Rôle | Couple mesuré | Rapport |
|---|---|---|---|
| `#221a14` encre | texte | sur crème `#f6efe0` | 14,96:1 |
| `#574b3f` encre passée | texte secondaire | sur crème | 7,39:1 |
| `#5e554b` crayon foncé | n° des pochettes vides | sur canson `#dde7ec` | 5,81:1 |
| `#827767` crayon | pointillé des pochettes vides | sur canson | 3,49:1 |
| `#b0362b` encre de tampon | tampons, « collée » | sur crème / sur planche `#ecebe6` | 5,38 / 5,16:1 |
| `#b34a33` fil rouge | canevas, couture | sur bristol `#fffaf0` | 5,12:1 |
| `#3e6587` toile de jean | barres du graphique | sur bristol | 5,91:1 |
| `#b48a5a` kraft | établi | encre / bord d'onglet sur kraft | 5,48:1 |
| corail `#e9a08a`, sauge `#b3c9a4`, moutarde `#e8c266`, ciel `#a9c6d8`, lilas `#cdbad6`, carton `#c3bbad` | onglets, tickets | encre dessus | 8,04 à 10,07:1 |
| `#7f5a33` rabat de la pochette | en-tête de l'ajout | bristol dessus | 5,91:1 |
| `#d2b58a` intérieur de la pochette | fond de l'ajout | encre dessus | 8,74:1 |
| gommette `#e8c266` | « ×N » | encre dessus | 10,07:1 |

Les couleurs de séries (`binderThemes`) restent celles de l'application, posées en toile sur le
dos des carnets ; le texte est toujours sur une étiquette crème collée, et le fil de progression
prend l'`accent` du thème, déjà mesuré à 3:1 dans l'application.

## Typographie

- **Bricolage Grotesque** (variable, axes graisse, chasse, taille optique) : titres en 800 à taille
  optique 96, textes, chiffres tabulaires ; libellés d'onglets en chasse 78 %.
- **Caveat** : l'écriture à la main — numéros des pochettes vides, notes de marge, sous-titres,
  compteurs des étiquettes à ficelle.
- **Special Elite** : la machine à écrire — étiquettes de compteurs, tampons, cote des séries,
  entrées du sommaire, autocollants de tri.

Champs de saisie en 17–18 px (pas de zoom iOS). Sous-ensembles latins copiés dans `fonts/`.

## Grammaire des icônes

Chaque icône est un **morceau de papier découpé** (forme pleine) traversé de **points de couture**
(trait pointillé dans la couleur du support) ou d'un **fil tendu** (trait plein arrondi). Deux
variables CSS les teintent : `--ip` (papier) et `--it` (fil). Exemples : la maison cousue, la pile de
carnets, le classeur ouvert, l'enveloppe au « + », la croix de point de croix pour fermer, les
réglages en fils tendus à boutons de couture. Le symbole Kibôtos est écrit sur un **ruban de
masquage moutarde**, ΚΙΒΩΤΟΣ tapé dessous ; le favicon est une étiquette de kraft à ficelle tamponnée
d'un K.

## Mouvement

- Feuilletage de trois feuillets au changement de section (0,46 s).
- Page qui se courbe (0,7 s, ou au doigt), tampon frappé (0,5 s, léger rebond).
- Onglet qui sort de 10 px au toucher, qui suit le doigt quand on le tire.
- Sommaire qui glisse, intercalaires qui arrivent en éventail ; feuilles basses qui montent.
- Étiquette à ficelle qui se balance ; carte qui « glisse » en tête du lot ; cœur collé d'un coup.
- **`prefers-reduced-motion: reduce`** : tout est coupé, la page change sans courbure, le tampon
  apparaît sans frappe.

## Ce qui le rend unique

Une seule matière, le papier, qui porte aussi la **structure** : la navigation est faite
d'intercalaires qu'on tire, l'action principale est une pochette d'angle, la progression est un
**canevas brodé** (une croix par carte, une rangée par double page du classeur), les séries sont une
**pile de carnets** dont l'épaisseur suit la taille et dont la progression est **cousue sur le dos**,
les filtres sont des autocollants qu'on décolle, la valeur de chaque compteur est un ticket perforé,
la fiche d'une carte est une **étiquette d'herbier** avec ses bâtons de comptage.

## Ce qui resterait à faire pour l'intégrer

- Brancher sur l'API (`/api/board`, `/api/series/:id/binder`, `/api/collection`) au lieu de
  `_shared/data.js` ; passer les écritures par `useCollectionMutations()`.
- Porter le carnet en **modèle d'affichage** (`templates/craft/tokens.css` + `config.js`) : les onglets
  deviennent la `nav` du profil `phone`, la pochette d'angle le bouton d'ajout ; vérifier
  `check-contrast.mjs` sur ces jetons.
- La courbure de page : la reprendre dans `Binder.jsx` (elle tient dans ~80 lignes : médiatrice,
  `clip-path`, matrice de réflexion) et l'étendre à la double page sur grand écran.
- Remplir les intercalaires secondaires (inventaire, échanges, historique, catalogue, import) ;
  pochettes transparentes (section 9) dans le même langage (le dos de la carte en papier kraft).
- Un thème sombre (« l'atelier le soir ») reste à dessiner et à mesurer.
