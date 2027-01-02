# L'application mobile

L'espace collectionneur sur téléphone, **sans administration**, en **sept
thèmes** très différents, au choix dans les Réglages. Elle s'ouvre dans un
navigateur (`/mobile/`, servie par Kibôtos) et se compile en **APK
Android** par Capacitor 9.

Ce document décrit le code. Pour l'usage, l'installation et Android pas à
pas : `mobile/README.md`. Pour le lecteur de cartes par caméra :
`mobile/LECTEUR.md`. Pour les choix de design : `mobile/designs/BRIEF.md`.

## Principe

- **Des sources, et ce qu'elles donnent.** On écrit dans `mobile/app/src/`, en
  modules ; `npm run mobile:assemble` en fait les fichiers de `mobile/app/www/`,
  **versionnés** : servir le site ou construire l'APK ne demande pas de les
  refaire, et `npm run check` échoue s'ils ont vieilli. `www/` est servi tel quel : des
  scripts classiques (pas de modules, pas de JSX), du CSS, des polices
  copiées. Ce qu'on modifie est ce qui tourne.
- **Un noyau, sept thèmes.** Le noyau `www/kb/kb.js` fait tout ce que les
  thèmes partagent. Chaque thème `www/themes/<id>/` est une application
  complète, issue d'une maquette de `mobile/designs/`, qui **lit**
  `window.KIBOTOS` et **écrit** par `window.KB`.
- **Le serveur fait foi.** Un thème répond tout de suite à l'écran ; si le
  serveur refuse, le noyau affiche son message et recharge la page pour
  redire l'état réel (`echec()` dans `kb.js`).

## Fichiers

```
mobile/app/
  src/                    LES SOURCES : un fichier, un sujet, sous les mêmes règles que le reste
    noyau/                window.KB : requête, session, séries, étagères, feuilles, retour, sons
    parties/              ce qui se charge à la demande : un fichier donne un fichier de kb/ ;
                          un dossier qui a un index.js n'en donne qu'un (lecteur, livre/livre…)
    themes/<id>/          le thème : adresse, routeur, menu, vues/ ; et analyse.js
  capacitor.config.json   appId com.cephalosophie.kibotos, webDir www, androidScheme http
  package.json            Capacitor (core, android, app), Tesseract.js ; scripts sync, android, open, run
  www/
    index.html            page d'entrée : charge kb/kb.js puis kb/entree.js
    kb/
      kb.js               le noyau, assemblé
      regles.js           les règles pures du serveur et du web, importées telles quelles
      classeur.js         quelle carte dans quelle pochette (`KB.classeur`), chargé avant le thème
      mon-classeur.js     la feuille « Mon classeur » : pochettes, feuilles, couleur, reliure, rangement
      livre/              le grand classeur : une ou deux pages selon la pose du téléphone
      mur/                tous les classeurs en petit, là où ils sont rangés
      carnet/             le carnet d'échange, et ce que le téléphone garde pour marcher sans réseau
      verifier/           le second scan : l'ai-je, en combien d'exemplaires, où ?
      accord.js           l'accord demandé avant ML Kit (APK, à la demande)
      compte.js           supprimer son compte (chargé à la demande)
      licences.js, .json  les licences des logiciels et des polices ; la liste est écrite par `npm run licences`
      entree.js           serveur (APK), connexion, inscription, choix des collections et du thème
      lecteur.js          le lecteur de cartes, chargé à la demande
      kb-systeme.css      styles des écrans du noyau (dans un Shadow DOM)
      icone.svg, sans-visuel.svg, fonts/
    themes/<id>/
      index.html          la coquille du thème ; charge ../../kb/kb.js avec data-theme="<id>"
      app.js              le thème, assemblé
      styles.css, favicon.svg, fonts/
      analyse.js          le rideau du lecteur, dans ce thème ; chargé à l'ouverture de la caméra
      livre.css           l'habit du grand classeur, du mur et du carnet dans ce thème
      systeme.css         l'habit des feuilles communes dans ce thème : palette, lettre, rayon, ornement
    vendor/tesseract/     moteur de lecture du navigateur, copié par tools/vendor.mjs
  android/                projet Android généré par Capacitor, avec :
    app/src/main/java/com/cephalosophie/kibotos/
      MainActivity.java   enregistre le plugin, demande ACCESS_LOCAL_NETWORK
      KbCameraPlugin.java CameraX + ML Kit : ouvrir, fermer, regler, lampe, rafale, stop
      KbPosePlugin.java   coucher ou redresser l'écran, même rotation verrouillée (`fixer`)
  tools/
    assembler.mjs         src/ → www/ (npm run mobile:assemble ; -- --suivre ; -- --verifier)
    icones.mjs            icône et écran de démarrage Android, tirés de www/kb/icone.svg
    serveur.mjs           écrit SERVEUR_PAR_DEFAUT dans src/noyau/config.js, et réassemble (npm run mobile:serveur)
    tiers.json            polices et bibliothèques Android embarquées, pour `npm run licences`
    vendor.mjs            copie Tesseract.js dans www/vendor/ (chemins locaux, pas de CDN)
```

## Les sept thèmes

| `id` | Nom | Particularité |
|---|---|---|
| `electrique` | Haute tension | |
| `plante` | L'herbier | |
| `mer` | Le grand large | thème par défaut (`THEME_PAR_DEFAUT`) ; le fond change avec la profondeur |
| `sable` | Les dunes | |
| `feu` | La forge | garde ses sept niveaux d'exemplaires (×7+), qui portent ses filtres |
| `craft` | L'atelier papier | |
| `arcade` | La borne | revient d'une fiche par son bouton B |

La liste (`THEMES`, avec `fond`, `encre`, `accent`, `matiere`) est en tête
de `kb.js`. Chaque thème a ses écrans en ancres : `#/accueil`, `#/series`
(Mes séries), `#/classeurs` (Mes classeurs), `#/cartes` (Mes cartes), et
selon le thème `#/classeur`, `#/carte`, `#/ajout`.

## Démarrage d'une page

1. **Entrée** (`www/index.html`) : `kb.js` puis `entree.js`. Dans l'APK,
   choisir le serveur s'il n'y en a pas ; se connecter ou s'inscrire ; au
   premier lancement, choisir ses collections et son thème. Puis
   redirection vers `themes/<id>/index.html#/accueil`.
2. **Thème** (`themes/<id>/index.html`) : `kb.js` est chargé avec
   `data-theme="<id>"` et appelle `demarrerTheme(id)` :
   - voile de chargement aux couleurs du thème ;
   - `GET /auth/me` (401 → retour à l'entrée ; aucune collection → entrée) ;
   - `chargerDonnees()` : `GET /series/tracked`, `/favorites`,
     `/series/binders`, puis le **deck** de la série affichée
     (`GET /series/:id/deck`) ;
   - pose `window.KIBOTOS`, **puis** charge `app.js` du thème ;
   - aucune série suivie : écran « sans série » du noyau.
3. Changer de **thème** ou de **série** recharge la page.

## Ce que le noyau donne au thème — `window.KIBOTOS`

Construit par `chargerDonnees()`. Le thème n'appelle jamais l'API pour lire.

| Champ | Contenu |
|---|---|
| `cards[]` | les cartes de la série affichée : `id`, `index`, `number`, `identifier`, `name`, `rarity`, `illustrator`, `price`, `image` (adresse complète), `qty` (**au niveau affiché**), `qtyTotale`, `favorites[]`, `firstAt`, `lastAt`, `versions[]` (tirages qui existent), `tirages` (combien j'en ai de chacun), `buts[]` (objectifs qui la demandent) |
| `series[]` | les séries suivies, **l'affichée en premier** : `id`, `code`, `setNumber`, `name`, `alias`, `theme`, `covers`, `runLabels`, `runs`, `booster`, `total`, `owned`, `ownedQty`, `valueEur`, `binder` (le vrai classeur : format jusqu'à 6 × 6, feuilles, couleur des pages, rangement ; `binders[n]` pour les suivants), `accueil`, `levels`, `buts[]` et `but` (objectifs, et celui qu'on poursuit), `favoris[]` (niveaux au cœur), `dos`, `language`, `printedTotal` |
| `currentSeriesId`, `niveau`, `niveauTitre` | la série et le classeur affichés |
| `totals` | compteurs de la série au niveau affiché |
| `mesSeries`, `mesClasseurs` | les deux étagères (`construireClasseurs`) : une entrée par série (×N) ou par fois, avec `couverture`, `matiere`, `titre`, `sous`, `serieNom`, `fois`, `voir`, `kb`, `owned` / `total` / `pct` (de l'objectif poursuivi), `objectif`, `favori`, `ouvert` |
| `limiteClasseurs` | `{ used, max, remaining, custom }` |
| `lot` | `{ max, compteRepetitions }` : le booster de la série |
| `favorites[]` | `{ id, name, color, count }` |
| `user` | `{ name, username }` |
| `binderThemes` | les 24 couvertures |
| `today`, `generatedAt`, `exemple`, `exempleIndex`, `exempleNom` | dates ; un exemple de saisie tiré de la série |

**Niveau n** : chaque carte y vaut `max(0, quantité − (n − 1))`, comme
`levelFields()` côté serveur. Les écrans du thème le montrent sans le
savoir.

## Ce que le noyau offre au thème — `window.KB`

| Groupe | Fonctions |
|---|---|
| Écrire | `ajouterLot([{ index \| card, qty, tirages? }])` → `POST /collection/batches` ; `ajouterExemplaire(ref, ±1)` → `…/increment` ; `favori(ref, listeId, mettre)` ; `peutFavori(ref)` |
| Booster | `KB.booster.max()`, `repetitions()`, `charge(lignes, cle)`, `plein(lignes, cle)`, `accepte(lignes, cle, nouvelle)`, `unite()`, `refus()` ; `cle` nomme le champ de quantité des lignes du thème |
| Naviguer | `aller(code)` (les codes `data-kb`), `ouvrirSerie(id)`, `ouvrirClasseur(id, n)`, `retourFiche()` (libellé du retour), `reglages(onglet?)`, `historique()`, `ceder(index)` |
| Objectifs | `KB.objectifs` (ci-dessous) |
| Bibliothèque | `KB.bibliotheque`, `KB.rayon` (ci-dessous) |
| Pochettes | `KB.classeur` (ci-dessous) |
| Classeurs | `habiller(id, n)` (couverture), `reglagesClasseur()` (« Mon classeur »), `choisirClasseur()`, `couverture(...)`, `libelleClasseur(...)`, `texteClasseurs()`, `lieuClasseur(id, n)`, `classeursRegles(liste, format)` |
| Grand classeur, mur, carnet | `KB.livre`, `KB.mur`, `KB.carnet` : `ouvrir(options)`, `retour()` (ci-dessous) |
| Place | `caler()` : donne au classeur toute la place libre (« Le classeur à la taille de l'écran ») |
| Affichage | `toast(texte, ton)`, `effet('page' \| 'ajout' \| 'lot' \| 'prise' \| 'refus')` (son et vibration du thème), `vibrer(motif)` (seulement si le collectionneur le veut), `repartition(cartes)` (groupes d'exemplaires au-delà de 8), `eur()`, `nb()`, `esc()`, `el(html)` |
| Feuilles du noyau | `ouvrirFeuille`, `fermerFeuille`, `couche`, `blocThemes`, `indisponible` |
| Tirage, dans le lot | `KB.lot.puce(ligne)` : le bouton « Standard », « Reverse », « 1 Reverse · 1 Standard » à poser dans la ligne (`''` si la carte n'a qu'un tirage) ; un toucher passe à la combinaison suivante. `ligne.tirages` (un nom par exemplaire, `null` = ordinaire) vit sur la ligne du thème et part avec elle |
| Lecteur | `KB.lecteur.brancher({ ajouter, retirer, valider, ligne })`, `KB.lecteur.ouvrir()`, `verifier()` (le scan qui n'ajoute rien), `fermer()`, `actif()` |
| Session et serveur | `version`, `natif`, `serveur()`, `definirServeur()`, `requete(chemin, options)`, `connecter`, `inscrire`, `moi`, `deconnecter`, `mettreAJourCompte`, `themes`, `themeCourant`, `changerTheme`, `urlTheme(id, ancre)` |

### Les objectifs — `KB.objectifs`

Le serveur dit quelles cartes et quels tirages chaque objectif demande ; le
noyau **recompte sur les cartes en mémoire** : l'écran répond sans réseau et
reste juste après un ajout. Les mêmes règles que `goals.js`.

| Appel | Rend |
|---|---|
| `liste()` | les objectifs, « Toute la série » en tête : `{ cle, nom, court, note, cartes, total, owned, manque, pct, actif }` ; `[]` si la série n'en a pas |
| `actif()` | celui qu'on poursuit, toujours défini (`cle` null = toute la série) |
| `cartes()` | les cartes **du classeur**, dans l'ordre des pochettes |
| `page(index)`, `voisine(ref, ±1)` | la page d'une carte (`null` hors de l'objectif) ; la carte d'après ou d'avant |
| `manque(ref)`, `aTrouver(ref)`, `tirages(ref)` | tirages manquants d'une carte possédée ; reste-t-il à trouver ; combien de chaque tirage |
| `choisir(cle)` | change d'objectif : aussitôt à l'écran, puis `PATCH { goal }` |
| `quandChange(fn)` | le thème s'y redessine : `fn({ raison: 'objectif' \| 'tirage', page })`, `page` gardant en vue la carte qu'on regardait |

**Piège** : une page de classeur ne se déduit plus de `index`. Tout ce qui
pagine part de `KB.classeur` ; `K.cards` reste la série entière, pour « Mes
cartes », l'ajout et la caméra.

### Les pochettes — `KB.classeur`

Le téléphone range les mêmes cartes aux mêmes places que le web, donc que le
vrai classeur : pochettes laissées vides, page neuve, cartes déplacées,
reverses à côté, tomes. Les règles sont celles du serveur, importées
par `mobile/app/src/parties/regles.js` : il n'y en a pas de copie.

| Appel | Rend |
|---|---|
| `pages()`, `tomes()`, `tome(p)` | combien de pages, de tomes ; le tome d'une page, et sa page dans ce tome |
| `pochettes(p)` | autant d'entrées que la page a de pochettes : une carte, ou `null` |
| `cartes(p)` | les seules cartes de la page, pour les compter |
| `poche(p, i)` | l'attribut à poser sur une pochette sans carte (`data-kb-poche`) |
| `marque(carte)` | « Reverse », quand ce tirage a sa pochette à lui |
| `place(ref)`, `etat(p)`, `plage(p)`, `etiquette(p)`, `repere(p)` | où est une carte ; ce qu'il reste à trouver sur une page ; ses mots |
| `colonnes()` | combien de colonnes au plus pour ce qui se règle en CSS |

Une carte d'une pochette de tirage est une **vue** de la vraie : même
`index`, mais `qty` ne compte que ce tirage.

### Le classeur à la taille de l'écran — `KB.caler()`

La taille des cartes passe avant le décor : sur chaque écran, le classeur prend
la plus grande largeur qui tienne entre son en-tête et les commandes. Le thème
marque trois éléments, le noyau mesure (`noyau/caler.js`) et rend deux variables.

| Attribut | Élément |
|---|---|
| `data-kb-cadre` | ce qui grandit ; reçoit sa largeur dans `--kb-l` |
| `data-kb-suite` | ce qui, dessous, doit rester visible (les flèches) |
| `data-kb-sol="<px>"` | la commande fixe sous laquelle rien ne passe ; le nombre retire ce qui en dépasse vers le haut |

`--kb-reste` (sur la racine) est la hauteur inutilisée : un thème s'en sert pour
espacer. Le noyau recale à chaque rotation et quand les polices arrivent ; un
thème rappelle `KB.caler()` quand il change de page ou de format. Arcade n'en a
pas besoin : son écran est un conteneur mesuré en CSS (`container-type: size`).

### Le grand classeur — `KB.livre`

Plein écran, un seul moteur, sept habits (`themes/<id>/livre.css` : des
variables, la matière, la reliure).

- **Téléphone couché : deux pages. Debout : une.** `livre/pose.js` suit le
  téléphone ; dans un classeur, le coucher suffit à ouvrir le grand classeur,
  le redresser le referme (`seul`).
- **L'icône** passe à l'autre pose, comme sur une vidéo. Elle tient jusqu'à ce
  que le téléphone soit vraiment tourné dans ce sens. Dans l'APK, `KbPosePlugin`
  couche l'écran même rotation verrouillée ; dans un navigateur, le verrou de
  l'écran s'il existe, sinon le classeur se tourne lui-même d'un quart de tour.
- **Réglages, « Quand je tourne le téléphone »** : le suivre, toujours deux
  pages, toujours une (`kb.livre.pose`).
- `tourner.js` : la feuille suit le doigt ; pincer ou toucher deux fois
  agrandit jusqu'à ×4. `carte.js` : une carte en main (exemplaires, − et +,
  la voisine). `bandes.js` : debout, le titre et l'avancement au-dessus, le fil
  des pages au-dessous. `volets.js` : trouver, plan des pages. `ranger.js` : prendre une
  carte, la poser ailleurs (`POST /series/:id/binder/arrange`).
- Le filtre (« Tout », « Manque », « En trop ») n'éclaire que ce qu'on
  cherche ; la flèche d'à côté saute à la page suivante qui en a.

### Le mur — `KB.mur`

Tous les classeurs en petit, groupés par emplacement ; recherche, filtre,
ordre (`WALL_ORDERS`, la règle du web). Un appui long en choisit plusieurs, et
« Ranger » leur donne un emplacement ou un format d'un coup
(`PATCH /series/binders`). Jusqu'à **24 classeurs** (`PEU`), de A à Z, une
seule grille, sans lettres, aux couvertures plus grandes : une lettre par
classeur ne range rien. `KB.mur.bouton(classe, icone)` : le bouton des
bibliothèques, vide jusqu'à six classeurs.

Le rayon s'arrête à **60 livres** (`RAYON_MAX`), puis « +441 Tout voir » mène
au mur : 501 livres prenaient de 0,5 à 2 s sur un téléphone six fois plus lent
que l'ordinateur de mesure, 0,25 à 0,5 s ensuite.

### Le carnet d'échange — `KB.carnet`

« Je cherche », « J'échange », « Tout » : les cartes de tous les classeurs,
chacune avec sa page et sa pochette. `carnet/monde.js` garde tout sur le
téléphone (IndexedDB `kibotos-carnet`) et ne redemande que les séries dont le
repère (`stamp`) a changé. **Sans réseau, le carnet et « Vérifier » marchent
encore** ; noter un échange, non. Un seul compte à la fois, et tout s'efface à
la déconnexion.

### Vérifier — `KB.lecteur.verifier()`

Le même viseur que l'ajout, un autre panneau : ×n en vert si on l'a, une cible
rose si elle manque, le reste en blanc, avec la pochette où elle est. **Rien
n'est ajouté, aucun scan n'est compté.** `verifier/reconnaitre.js` cherche dans
toutes les séries du carnet, puis au catalogue. Détail :
[LECTEUR.md](../mobile/LECTEUR.md), section 19.

### La bibliothèque — `KB.bibliotheque` et `KB.rayon`

« Mes classeurs » et « Mes séries » sont un **rayon de livres qui défile à
l'horizontale**. Le noyau filtre, cherche, trie et retient ; chaque thème
dessine ses livres.

- `KB.bibliotheque` : `filtres(quoi)` (tous, favoris, en cours, complets, à
  commencer), `tris()` (récents, avancement, nom, valeur), `etat()`,
  `regler({ filtre, tri, q }, quoi)`, `liste(quoi)` (favoris en tête),
  `vide(quoi)` (la phrase d'une liste vide), `favori(cle)`,
  `quandChange(fn)`. `quoi` : `'classeurs'` ou `'series'`.
- `KB.rayon(conteneur, { centre, memoire })` : écrit sur chaque
  `[data-kb-livre]`, image par image, sa distance au centre `--d` (en
  largeurs de livre) et `--a` (absolue, bornée à 1), et la classe
  `est-centre`. **Tout l'effet s'écrit en CSS** avec des `transform`.
  Toucher un livre de côté l'amène au centre, celui du centre s'ouvre ; un
  cran se sent sous le doigt ; les flèches du clavier marchent ; la place est
  retenue (`sessionStorage`).
- **Un seul livre** : les thèmes n'offrent alors plus de filtre, et `liste()`
  oublie celui d'avant, qui l'aurait caché.
- Ce que devient un classeur : une lame enfichée dans une baie (Électrique),
  un volume d'herbier où pousse une plante (Plante), un livre de bord sous
  l'eau (Mer), une stèle dans le sable (Sable), un livre ferré devant le four
  (Feu), un carnet cousu (Craft), une cartouche de jeu (Arcade).
- La largeur d'un livre est **fixe** : la faire varier selon `--d`
  déplacerait le défilement qui la calcule.

### Le rideau du lecteur — `themes/<id>/analyse.js`

`window.KBAnalyse = { style, html, phase? }` : la scène qui cache la caméra
pendant l'analyse, dans son propre Shadow DOM. Contrat complet dans
`lecteur.js`, « Le rideau », et [LECTEUR.md](../mobile/LECTEUR.md), section
18. Sans ce fichier, le noyau a un rideau à lui.

### Les codes `data-kb`

Un élément du thème portant `data-kb="<code>"` est intercepté par le noyau
**avant** les gestionnaires du thème (écouteur en phase de capture).

| Code | Effet |
|---|---|
| `reglages`, `catalogue` | Réglages, catalogue des séries |
| `serie:<id>` | afficher une autre série |
| `classeur:<id>:<n>` | ouvrir le classeur n d'une série |
| `couvertures`, `couverture:<id>:<n>` | toutes les couvertures ; celle d'un classeur |
| `reglages-classeur` | « Mon classeur » : couverture, pochettes, feuilles, couleur, reliure, rangement, emplacement |
| `livre` | le grand classeur, couché : deux pages |
| `tous-les-classeurs` | le mur : tous les classeurs, là où ils sont rangés |
| `carnet`, `verifier` | le carnet d'échange ; le scan qui n'ajoute rien |
| `choisir-classeur` | changer le classeur de l'accueil |
| `objectifs` | choisir l'objectif de la série, et la liste de ce qui reste à trouver |
| `tirages:<index>` | les tirages d'une carte : en ajouter un, ou dire que l'un des siens est une reverse |
| `favori:<cle>` | le cœur d'un classeur (`cle` = `<série>:<niveau>`) |
| `ceder:<index>` | échanger, donner, vendre, déclarer perdue |
| `tirage-lot:<index>` | le tirage d'une ligne du lot en cours (posé par `KB.lot.puce`) |
| `historique` | lots et mouvements, annulables |
| `retour` | revenir d'une fiche à la page d'où on l'a ouverte |
| `camera` | ouvrir le lecteur de cartes |
| `indispo:<nom>` | message « pas sur le mobile » |

Autres marques posées par un thème : `data-kb-poche="<numéro de pochette>"`
(`KB.classeur.poche(p, i)` ; pochette sans carte : le noyau y pose la carte
vue en transparence, `.kb-fantome`),
`data-kb-carte="precedente|suivante"` (balayer d'une fiche à l'autre),
`data-kb-champ` (champ de saisie que le lecteur remplace),
`data-kb-livre="<cle>"` (un livre du rayon), `data-kb-manque="<index>"`
(pochette garnie dont un tirage manque).

## Écrans du noyau

Entrée, Réglages, couvertures, « Mon classeur », céder, historique, messages
et le lecteur vivent dans un **Shadow DOM** (`#kb-systeme`, styles de
`kb-systeme.css`) ; le grand classeur, le mur et le carnet ont chacun le leur
(`#kb-livre`, `#kb-mur`, `#kb-carnet`) : aucun style de thème ne les atteint, et ils n'en
altèrent aucun. Un thème s'en sert sans en connaître le contenu.

`kb-systeme.css` dit **comment ces écrans sont faits**, par variables ;
`themes/<id>/systeme.css`, chargé après lui, dit **de quoi ils ont l'air** :

| Variables | Rôle |
|---|---|
| `--fond`, `--fond-2`, `--fond-3`, `--filet`, `--texte`, `--texte-2`, `--or`, `--sur-or`, `--rouge`, `--sur-rouge`… | la palette ; `--or` est l'accent du thème |
| `--lettre`, `--titre`, `--rubrique` | les polices du texte, d'un titre, d'un intertitre |
| `--r-feuille`, `--r-carte`, `--r-bouton`, `--r-puce` | les rayons |
| `--nuances` | couvertures par rangée dans l'éditeur (4 pour une lettre large) |

Un ornement par thème, sur le bord de la feuille : pixels, couture, bande de
danger, plaque chauffée, vague, double filet, grès. La page d'entrée, qui n'a pas
de thème, garde l'ardoise et l'or de `kb-systeme.css`. Le lecteur se règle par
`--lecteur-*`.

## Téléphone couché et tablette

- **Couché** (`orientation: landscape` et moins de 500 px de haut, en fin de
  chaque `styles.css`) : la barre du bas passe à droite (Haute tension, La borne)
  ou se réduit à une pastille (Le grand large, Les dunes) ; les étagères prennent
  la hauteur de l'écran.
- **À partir de 600 px de large**, « Mes cartes » range autant de colonnes de
  118 px qu'il en tient : plus de cartes, pas de plus grandes cartes.

## Boutique et scans (2.5.0)

- `connexionDuJour()` (`kb.js`) reçoit les diamants du jour une fois la page
  prête ; `KB.economie()` rend le dernier état connu.
- **`boutique.js`**, chargé à la demande : `data-kb="boutique"`,
  `KB.aller('boutique')`, ou les Réglages. Un premier toucher demande
  confirmation, le second achète.
- **`lecteur.js`** déclare un scan quand la carte entre dans le lot, montre le
  reste dans l'en-tête du viseur, et ne s'ouvre plus à zéro : la saisie au
  clavier reste libre.

## Mémoire locale

| Clé | Contenu |
|---|---|
| `kb.serveur` | serveur choisi dans l'application (APK) ; l'emporte sur `SERVEUR_PAR_DEFAUT` |
| `kb.jeton` | jeton de session (APK) |
| `kb.theme` | thème choisi |
| `kb.serie.<compte>.<catégorie ou tout>` | série affichée (`cleSerie()`) |
| `kb.niveau.<série>` | classeur affiché de la série |
| `kb.son.volume`, `kb.son.quand`, `kb.vibration` | sons et vibrations |
| `kb.biblio` | filtre et tri de la bibliothèque |
| `kb.vus.<compte>` | quand chaque classeur a été ouvert sur ce téléphone (tri « Récents ») |
| `kb.livre.pose` | `auto`, `couche` ou `debout` : l'affichage du grand classeur |
| `kb.mur.ordre` | l'ordre du mur |
| `kb.carnet.choix` | l'onglet, l'ordre et la série choisis dans le carnet |
| IndexedDB `kibotos-carnet` | les cartes de tous les classeurs, pour marcher sans réseau ; effacée à la déconnexion (`kb.carnet` dit qu'elle existe) |
| `sessionStorage kb.salon.*` | la personne et le lieu du dernier échange noté |
| `kb.lecteur.camera` | caméra retenue par le lecteur web |
| `kb.lecteur.accord` | `oui` ou `non` aux mesures de ML Kit ; absent tant que rien n'est répondu |
| `sessionStorage kb.lance.*` | classeur d'accueil déjà appliqué dans cette session |
| `sessionStorage kb.rayon.*` | le livre au centre de chaque rayon |
| `sessionStorage kb.parcours` | chaîne de l'historique, repli de `retourFiche()` |

## Navigateur ou APK

| | Navigateur (`/mobile/`) | APK |
|---|---|---|
| Origine | celle du serveur | `http://localhost` (`androidScheme: 'http'`) |
| Serveur | `location.origin` | `kb.serveur`, sinon `SERVEUR_PAR_DEFAUT` (`https://kibotos.cephalosophie.com`) |
| Session | cookie (`credentials: 'same-origin'`) | `Authorization: Bearer`, `credentials: 'omit'` |
| API | `/api/v1` | `/api/v1` |
| Visuels privés | cookie | liens signés `?exp=&sig=` |
| Lecteur | `getUserMedia` + Tesseract.js | `KbCameraPlugin` : CameraX + ML Kit |
| Coucher l'écran | verrou du navigateur, sinon le classeur se tourne lui-même | `KbPosePlugin` |
| Retour | historique du navigateur | bouton d'Android (`@capacitor/app`, `brancherRetour()`) : ferme, dans l'ordre, le lecteur, la feuille, le carnet, le mur, le grand classeur ; quitte depuis l'accueil, sinon `history.back()` |

## Android

- **Construire** : `npm run mobile:install` une fois, puis
  `JAVA_HOME=/opt/android-studio/jbr npm run mobile:android` (`cap sync`
  puis `./gradlew assembleDebug` ; Java 21 exigé). L'APK de débogage est
  dans `mobile/app/android/app/build/outputs/apk/debug/`.
- SDK : minimum 26, cible et compilation 37.
- `abiFilters` : `arm64-v8a`, `armeabi-v7a`, `x86_64` (ML Kit pèse 11 Mo par
  architecture).
- Dépendances natives : CameraX (`camera-camera2`, `camera-lifecycle`,
  `camera-view`), ML Kit `text-recognition` (embarqué, hors ligne).
- `MainActivity` demande `ACCESS_LOCAL_NETWORK` au démarrage : sans elle,
  Android 17 isole le réseau local et le WebView ne joint aucun serveur de
  la maison.
- **Version** : `versionName` et `versionCode` (`majeure × 10000 + mineure
  × 100 + correctif`) sont écrits par `npm run version:set`
  ([exploitation.md](exploitation.md#version)).
- **ML Kit** envoie à Google des mesures d'usage, sans option pour les
  couper : à déclarer (`docs/juridique.md`, sujet 4).

## Pièges connus

- `WebView.canGoBack()` ignore les changements d'ancre : le retour d'Android
  tente `history.back()` et, sans historique, remonte à l'accueil.
- Chrome et le WebView ne comptent pas plus de **50** entrées d'historique :
  `retourFiche()` lit d'abord `navigation.entries()` (Navigation API), la
  chaîne `kb.parcours` n'est qu'un repli.
- Un élément plus large que l'écran élargit la page et la garde dézoomée
  aux écrans suivants : plafonner ce qui peut grandir (marques
  d'exemplaires).
- Tesseract.js pointe par défaut vers un CDN : toujours lui donner les
  chemins de `www/vendor/` (règle 4).
- Les barres du système suivent la couleur **peinte en haut de l'écran**,
  pas une couleur par thème.
- La caméra exige une page sécurisée : APK, `127.0.0.1` ou HTTPS ; pas un
  téléphone en `http://192.168.x.x`.

- Une animation d'opacité qui reste appliquée (`both`, `forwards`) enferme
  l'écran dans son propre plan : un bouton fixe qu'il contient passe **sous** la
  barre du bas, quel que soit son `z-index`. Écrire `backwards`.

## Règles de lisibilité (2.2.0)

Aucun texte sous 11 px (12 px pour les libellés) ; le jargon d'un thème
habille les titres, jamais un chiffre ni une action ; un bouton qui n'est
qu'une icône porte aussi son nom s'il ouvre autre chose qu'un geste
évident ; cibles de 40 px au moins ; contraste 4,5:1. Pendant une action
rapide (le lecteur), des **couleurs et des gestes**, pas des phrases. Un titre
se lit en entier, sur un téléphone de 360 px aussi ; l'objectif y prend son nom
court (`o.court` : « Master »).

`e2e/mobile-legibility.test.mjs` le mesure dans les sept thèmes : six écrans en
quatre formats (360 × 640, 390 × 844, 844 × 390, 820 × 1180), le grand classeur
et huit écrans du noyau. Le contraste se lit sur l'image de l'écran, matières et
dégradés compris. Il ne juge pas un texte qui défile sous une commande, mais
celui qui y reste au bout de la page. La mesure est dans
`e2e/support/legibility.mjs`, sans rien de propre au mobile.

## Ajouter un écran ou une fonction

Voir [contribuer.md](contribuer.md#lapplication-mobile). En bref : ce qui
peut vivre dans le noyau y va (une fois) ; ce qui se voit s'écrit **sept
fois**, une par thème (`OBJECTIF.md`, Q8).
