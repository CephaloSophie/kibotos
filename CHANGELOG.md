# Journal des versions

Une entrée par version de Kibôtos. La version est une seule, partout : celle du
`package.json` racine (`npm run version:set`, `CLAUDE.md` section 20).

## 2.10.0 — 1er janvier 2027

Version mineure : la vitrine est refaite. Ce n'est plus un classeur dessiné avec
des cartes floutées, c'est un vrai classeur, avec de vraies cartes dedans.

### La vitrine

- **De vraies cartes** de Règne Delta et du 30ᵉ Anniversaire, dans des pochettes
  noires. On en touche une, elle sort ; les trois pochettes vides d'une page se
  garnissent, et la page est complète.
- **La vraie application, filmée** : les sept thèmes feuilletés sur les deux
  séries, avec des pages complètes et des cartes manquantes ; une page debout,
  deux pages couché, en plein écran ; le lecteur, le carnet, le mur de classeurs.
- **Sept sections, sept couleurs, sept lettres** : ΚΙΒΩΤΟΣ. La table change de
  couleur avec la section.
- **Téléphone et tablette debout** : une page à la fois, tournée du doigt,
  intercalaires et flèches sous le pouce.
- Une animation ne se charge que lorsque sa page s'ouvre.
- Deux tests permanents la parcourent et mesurent chaque page dans cinq formats
  et deux langues.
- Une carte touchée juste après un balayage s'ouvre toujours, même sur un
  téléphone lent.
- **À savoir avant de la mettre en ligne** : elle publie des visuels dont
  l'éditeur n'a pas donné l'accord (`docs/juridique.md`, sujet 1).

### Les sept thèmes mobiles

- **Le classeur prend toute la place** : une page entière, avec ses flèches, sur
  chaque téléphone, et des cartes jusqu'à moitié plus grandes sur tablette.
- **Les écrans communs portent le thème** : Réglages, « Mon classeur », céder,
  historique ont sa palette, sa lettre et son ornement. Ils étaient les mêmes
  partout.
- **Téléphone couché** : la barre du bas passe sur le côté ou se réduit, les
  étagères prennent la hauteur, rien n'est plus coupé.
- Titres entiers, même sur un petit écran ; les ornements ne mordent plus sur
  les cartes ; le grand classeur debout dit son titre et où en est chaque page.
- **107 défauts mesurés, 0 aujourd'hui** : un test lit chaque écran des sept
  thèmes dans quatre formats, contrastes compris.
- **Une feuille tirée vite, puis tenue immobile, retombe** : elle gardait l'élan
  du début du geste et tournait toute seule. Corrigé aussi sur la vitrine.

### L'application web

- **Le classeur tient tout entier à l'écran**, deux pages d'office sur
  ordinateur ; une seule ligne de commandes, le reste dans une feuille.
- **Une feuille à deux faces** se lève d'un côté et retombe de l'autre. Avant,
  la page de gauche restait blanche un instant.
- **Deux fois moins à télécharger** pour la première page : 100 Ko au lieu de
  196. Les autres écrans arrivent ensuite, sans qu'on attende.
- **Tout se lit et se touche** : textes agrandis, mots jamais coupés, boutons à
  la taille du doigt. Un test mesure les 18 écrans, sur quatre appareils.

### La base de données

- **MongoDB refuse lui-même** une donnée qui n'est à personne, une quantité sans
  ses exemplaires, des compteurs qui ne s'additionnent pas, un solde négatif.
  Aucune donnée à migrer.
- **`npm run data:check`** relit toute la base et dit ce qui s'y contredit, sans
  rien écrire.
- Un test ouvre chaque page, chaque tri et chaque filtre, et échoue si une seule
  requête lit une collection entière.

### L'infrastructure

- **`npm run backup:fetch`** rapporte sur votre ordinateur les copies
  quotidiennes du serveur, et recharge la dernière pour prouver qu'elle sert.
- `/api/health` dit quand une sauvegarde manque depuis deux jours.
- **Aucune faille connue** dans les dépendances des cinq applications, outils de
  compilation compris ; le back-office passe à Angular 22. `npm run deps:check`
  le redit quand on veut, et GitHub chaque lundi.
- Les deux contrôles passent côte à côte sur GitHub, aussi sur `mainV2`.

## 2.9.0 — 31 décembre 2026

Version mineure : le classeur de Kibôtos devient le vôtre, celui qui est posé
à côté de vous, qu'on en ait deux ou cinq cents. Aucune donnée à migrer : un
classeur auquel on ne touche pas reste comme il était.

### Votre classeur, à l'identique

- **« Mon classeur »**, sur le web et dans les sept thèmes : pochettes par page
  jusqu'à 6 × 6, nombre de feuilles, couleur des pages, anneaux ou couture,
  sens du rangement, une ou deux faces garnies, et l'endroit où il est rangé.
- **La couleur exacte** de la couverture, en plus des 24 proposées.
- **Rangé comme le vrai** : pochettes laissées vides, page de garde, page neuve,
  cartes déplacées à la main, reverses à côté de leur carte ou toutes à la fin.
  Quand les feuilles sont pleines, un second tome commence.
- **Chaque classeur a ses réglages** : le deuxième suit le premier tant qu'on
  n'y touche pas. Ranger ne change aucune carte ni aucun compteur.

### Le téléphone tourne, le classeur aussi

- **Couché, deux pages ; debout, une.** L'affichage suit le téléphone.
- **Une icône passe à l'autre affichage**, comme sur une vidéo, même quand la
  rotation est verrouillée. Les Réglages fixent l'un des deux pour de bon.
- La feuille suit le doigt, deux doigts agrandissent, une carte touchée se
  prend en main : combien d'exemplaires, combien en trop.
- Un filtre n'éclaire que ce qui manque, ou que ce qui est en trop ; une
  flèche mène à la page suivante qui en a.
- Sur le web, un téléphone couché montre aussi deux pages.

### Dans un salon, à une table d'échange

- **Vérifier une carte** : un second scan, à part de l'ajout. Il dit si vous
  l'avez, en combien d'exemplaires et dans quelle pochette. Rien n'est ajouté,
  aucun scan du jour n'est compté.
- **Le carnet d'échange** : ce que vous cherchez, ce que vous pouvez échanger,
  tous classeurs réunis, avec la page et la pochette. Une reverse qui complète
  un master set n'est jamais proposée à l'échange. Un échange se note en trois
  touchers.
- **Sans réseau**, les deux marchent avec ce que le téléphone a gardé ; tout
  s'efface à la déconnexion.
- Sur le web, la liste se copie ou s'imprime.

### De deux à cinq cents classeurs

- **Tous vos classeurs d'un coup d'œil**, groupés par emplacement, avec
  recherche et ordre : « Tous mes classeurs » sur le téléphone, « Ensemble »
  dans « Mes séries ».
- **En ranger plusieurs d'un coup** : le même emplacement, le même format.
- Avec 500 classeurs et 20 000 cartes, sur l'ordinateur de mesure : tous les
  classeurs en 0,4 s sur le web, en 0,25 s sur un téléphone simulé six fois plus
  lent. Le rayon du téléphone s'arrête à 60 livres, puis mène à l'ensemble.

### Corrigé

- **La sauvegarde de la collection** ne gardait que les cartes et le suivi :
  elle garde maintenant les classeurs — format, couvertures, noms, objectif,
  cartes rangées à la main. La recharger ne défait pas un classeur réglé depuis.
- **Une recherche tapée très vite** dans une page dont l'adresse suit les
  filtres pouvait s'effacer.

## 2.8.0 — 31 décembre 2026

Version mineure : ce qui manquait pour confier Kibôtos à d'autres que son
auteur. Aucune donnée à migrer, rien à ressaisir.

### Des exemplaires qui se perdaient

- **Seize « + » d'un coup n'enregistraient que huit exemplaires** : deux
  écritures simultanées du même compte s'effaçaient l'une l'autre. Elles
  passent maintenant l'une après l'autre. Une collection saisie en tapant vite
  peut compter moins que la réalité : un pointage (Inventaire) le dira.
- **Une annulation d'échange refusée** retirait quand même la carte reçue :
  elle ne touche plus à rien.
- **Annuler** un échange, un don, une vente ou une perte rend les mêmes
  exemplaires : leur date, leur note, et les étiquettes et favoris de la carte.

### Standard ou reverse, partout

- Le tirage se choisit **au moment de l'ajout** : sur la ligne du lot, et sur
  la carte que le lecteur vient de reconnaître, sur le web et dans les sept
  thèmes.
- **En cédant une carte**, on dit quel tirage part, et lequel arrive.

### Votre compte, vos données

- **Supprimer son compte** soi-même : « Mon compte », Réglages du téléphone,
  et la page publique `/supprimer-mon-compte` que Google Play exige.
- **Votre accord avant la caméra** : dans l'APK, le lecteur de Google envoie
  des mesures techniques ; on le dit avant, et refuser garde le clavier.
- **Licences** des logiciels et des polices : `/licences`, et les Réglages du
  téléphone. `npm run licences` les écrit, `npm run check` les surveille.

### Un serveur qui se protège

- **Une copie complète de la base chaque jour**, gardée 30 jours
  (`KIBOTOS_BACKUP_DAYS`) ; `npm run restore:full` en recharge une dans une
  base neuve, jamais par-dessus une autre.
- **Un plafond d'espace** pour les visuels d'un compte : personne ne remplit
  seul le disque partagé.
- **Bibliothèques à jour** : pilote MongoDB 7, Mongoose, React Router 7 et
  adm-zip, dont les versions précédentes avaient des failles publiées.

### Des contrôles qui voient le téléphone

- Les **sept thèmes mobiles** sont pilotés dans un vrai navigateur (`npm run
  e2e`) : écrans, bibliothèque, lot, lecteur, reverse, licences.

## 2.7.0 — 31 décembre 2026

Version mineure : trois fonctions nouvelles, écrites dans l'architecture de la
2.6.0 ; les données s'enrichissent sans rien changer de ce qui existe.

### Finir une série : set principal, master set, master ultra set

- **Trois objectifs par série**, réglés dans le back-office (fiche d'une
  série, onglet « Objectifs ») : quelles cartes, quels tirages, combien. Chaque
  collectionneur choisit celui qu'il poursuit, ou toute la série : le
  classeur, le pourcentage et les cartes à trouver suivent, sur le web et dans
  les sept thèmes mobiles.
- **Les tirages comptent** : un exemplaire peut être une reverse. Une
  pochette garnie dont la reverse manque porte une marque ; la fiche d'une
  carte dit combien on a de chaque tirage, en ajoute un, ou corrige.
  Un exemplaire dont on n'a rien dit reste « Standard » : rien à ressaisir.
- **Règne Delta** : 103, 228 (141 cartes et 87 reverses), 234.
  **30ᵉ Anniversaire** : 128, 158, 191. Sources et réserves dans
  `docs/regles-metier.md`. Dates de sortie et trois illustrateurs complétés.
- Une page du classeur est « Complète » quand plus aucun tirage demandé n'y
  manque.
- Une carte cédée ou perdue, puis rendue par une annulation, garde son tirage.
- Les compteurs de toujours (exemplaires, doublons, valeur…) ne changent pas.

### Une bibliothèque qui défile

- **« Mes classeurs » et « Mes séries » du mobile** : un rayon de livres à
  l'horizontale, dessiné pour chacun des sept thèmes ; celui du milieu sort
  et montre sa couverture. Avant, douze classeurs se partageaient la largeur
  de l'écran, à 20 px chacun.
- **Filtres** (favoris, en cours, complets, à commencer), **tri** (récents,
  avancement, nom, valeur) et **recherche**.
- **Classeurs favoris** : un cœur par classeur, partagé entre le web et le
  téléphone ; filtre « Favoris » dans « Mes séries » du web.

### Le lecteur de cartes dit qu'on peut relâcher

- Dès que les photos sont prises, un **rideau** aux couleurs du thème cache la
  caméra : « C'est bon, relâchez », avec un déclic et une petite vibration.
  La carte reconnue s'affiche ensuite en grand, sur ce décor
  (`mobile/LECTEUR.md`, section 18).
- Dans un navigateur aussi : trois clichés, puis l'analyse derrière le rideau.
- Le lecteur respecte le réglage des vibrations, qu'il ignorait.

## 2.6.0 — 23 décembre 2026

### Refonte de l'architecture, des environnements et des contrôles

Version mineure : ni l'API, ni les données ne changent, et les écrans sont les
mêmes. C'est l'intérieur qui est refait.

- **Le serveur** est rangé en modules : une adresse, un cas d'usage par
  fichier, des règles métier pures ; **le web** en fonctionnalités, un composant
  par fichier ; **la vitrine** et **l'interface du back-office** de même.
- **Cinq environnements** — `local`, `dev`, `test`, `recette`, `prod` —, chacun
  avec ses ports et sa base (`config/environments/`). Un environnement de
  travail refuse de démarrer sur une base qui n'est pas la sienne ; `npm run
  env` dit où l'on est, `npm run env:clone` remplit une base de travail.
- **`npm run check`** contrôle tout en moins d'une minute : tests,
  compilations, règles de code, frontières entre couches, contrastes,
  documentation, version. **`npm run e2e`** joue les parcours dans un vrai
  Chrome. L'intégration continue lance les deux.
- **Tests nouveaux** : règles du domaine, lots, échanges, pointage, import de
  collection, règles du web et de la vitrine, menu du back-office.
- **Documentation** réécrite ; `docs/environnements.md` est nouveau.

Ce qui change à l'usage :

- un refus du serveur qu'aucun écran ne montrait est maintenant affiché ;
- retirer le dernier exemplaire d'une carte dit « retirée de la collection »
  au lieu de « ×0 » ;
- sur la page d'une série, une seule fenêtre s'ouvre à la fois ; dans
  « Vérifier une carte », choisir une autre carte efface l'ancienne erreur ;
- à égalité, les listes gardent toujours le même ordre ;
- les réglages d'une série sont vérifiés en entier avant d'être écrits ;
- une sauvegarde automatique qui échoue prévient dans le journal.

À savoir pour développer et mettre en ligne :

- **`npm run dev` travaille sur sa propre base** (`pokedex_dev`), plus sur la
  vraie collection ; le profil de l'environnement l'emporte sur `.env` pour les
  ports et la base ;
- **avant la prochaine mise en ligne**, ajouter `KIBOTOS_ENV=prod` au `.env` du
  serveur (`deploy/README.md`) ;
- les maquettes mobiles s'ouvrent sur le port 4180, le 4200 étant pris par `dev`.

## 2.5.0 — 23 décembre 2026

### Un back-office à part, des diamants et une boutique

Version mineure : l'API des collectionneurs s'agrandit sans rien casser, et
sans réglage publié rien ne change pour eux. **L'administration, elle,
déménage** : `/admin` et `/api/admin` n'existent plus.

- **Le back-office** (`backoffice/`) : serveur TypeScript et interface
  Angular, avec sa base, ses comptes et son journal ; interface et menu de
  celui de Kýdos. Il reprend le catalogue, les validations, les catégories,
  les joueurs et le journal. Documentation : `docs/backoffice/`.
- **Compte gratuit et VIP** : classeurs à l'inscription, cartes par classeur,
  scans par jour, avantages des VIP, cadeau d'inscription.
- **Diamants** : gagnés une fois par jour en ouvrant Kibôtos, par jours de
  suite ; ils se convertissent en classeur ou paient une offre.
- **Boutique** : modèles de classeurs de capacités différentes, jours VIP,
  scans, plans composés. Sur le web (`/boutique`) et sur mobile (Réglages →
  « Diamants et boutique »).
- **Scans par jour** : compteur dans le viseur ; la saisie au clavier reste
  libre.
- **Intégrations** : AdMob (Android et iPhone), comptes Google Play et App
  Store à clés chiffrées. L'achat en euros et l'affichage des annonces
  restent à écrire dans l'application mobile.
- **PM2** lance le projet entier : `npm run pm2:start`.
- **Mise en ligne** : `npm run deploy` demande désormais
  `--avec-backoffice` ou `--sans-backoffice`.

À faire après la mise à jour : `npm run backoffice:init`,
`backoffice:install`, relancer Kibôtos, `backoffice:admin`
(`docs/backoffice/exploitation.md`).

## 2.4.0 — 22 décembre 2026

### La vitrine : Kibôtos présenté comme un classeur

Version mineure : une page nouvelle, servie à « / » aux visiteurs ; ni l'API
ni les données ne changent.

- **À « / », un visiteur sans session voit la vitrine**, plus l'écran de
  connexion : un classeur fermé au milieu de la page, qu'on ouvre en tournant
  la couverture. Avec une session, « / » sert l'application, comme avant
  (`Vary: Cookie`, sans cache). `/decouvrir` sert toujours la vitrine ; une
  page de l'application ouverte sans session y renvoie, et la connexion
  ramène à cette page.
- **Le classeur** : la couverture ; puis, à gauche, l'intérieur noir mat du
  carton (la page 0 : se connecter, créer un compte) et la page 1 à droite ;
  puis 2-3, 4-5… jusqu'au carton arrière et au **dos** : « Cephalo Sophie,
  la maison de Kibôtos », avec le lien vers cephalosophie.com.
- **Tourner la page comme dans un vrai classeur** : chaque feuille pivote en
  3D sur la reliure, aux anneaux de laiton. Boutons Précédent et Suivant,
  menu déroulant des pages, molette, flèches du clavier, geste de la souris
  ou du doigt (la feuille suit le geste) ; plusieurs pages d'un coup passent
  en rafale.
- **Des intercalaires de couleur** collés au bord des pages servent de menu :
  Entrer, Classeurs, Thèmes, Lecteur, Collections, Partout.
- **Sept thèmes en démonstration** (page 5) : le classeur Règne Delta tel que
  le montre l'application mobile, pochettes transparentes, dans chacun des
  sept thèmes, avec son animation de page. Les cartes sont **floutées** :
  chacune n'est plus qu'une grille de 3 × 4 couleurs moyennes ; aucun
  visuel, aucun nom, aucun texte de carte n'est publié.
- **Français et anglais**, au choix (FR / EN), mémorisé ; sinon la langue du
  navigateur.
- **Sur téléphone, une seule page** : on la tourne en balayant à gauche ou à
  droite, ou par les flèches du bas ; les intercalaires restent au bord.
- Moins de mouvement demandé par le système : les pages changent sans
  tourner, la démonstration attend qu'on la lance.

## 2.3.0 — 20 décembre 2026

### Scanner les cartes sans effort : rafale, ML Kit, confirmation en grand

Version mineure : un nouveau lecteur de cartes, une bibliothèque native dans
l'APK ; ni l'API ni les données ne changent.

- **Un viseur plein écran, un seul cadre** : celui de la carte. Le cadrage
  Référence et le zoom sont retirés (`mobile/LECTEUR.md`, section 17).
- **Une rafale** de 6 images en 0,9 s dès qu'une carte entre dans le cadre,
  même de travers, après la mise au point sur le bas de la carte ; pendant
  l'analyse, un trait balaie la carte, et l'on peut relâcher. Illisible :
  nouvel essai, seul.
- **Ajoutée tout de suite, montrée en grand** : bulle verte « +1 » (« +2 » si
  la carte est déjà prise ; une bulle chasse l'autre), la carte en grand avec
  **Confirmer** et **Annuler** ; puis la suivante. En bas, les cartes prises
  (×n ; un toucher en retire une) et Valider. Le retour d'Android vaut
  Confirmer.
- **Des couleurs et des gestes**, pas des phrases : coins blancs qui
  respirent (visez), accent et jauge (ne bougez plus), vert (reconnue),
  orange et coins qui s'écartent (plus loin), orange et cadre qui dit non
  (illisible), bleu (autre série), une petite carte qui sort (carte suivante).
- **Dans l'APK : CameraX et ML Kit** (`KbCameraPlugin.java`). La caméra
  native est sous la page rendue transparente ; ML Kit Text Recognition v2,
  embarqué, lit toute la carte sur le téléphone. La décision croise le **nom**
  et le **numéro** ; un numéro que le nom contredit n'est jamais retenu.
  Les images ne quittent pas le téléphone ; Google reçoit des mesures d'usage
  de ML Kit. APK de débogage : 47,5 Mo, limitée à trois architectures.
- **Dans un navigateur** : le même viseur, Tesseract.js en repli, sur trois
  bandes au lieu de deux (une carte plus petite que le cadre se lit encore).
- Une carte d'une **autre de vos séries** est reconnue à son code, même si
  son nombre de cartes diffère.

## 2.2.0 — 20 décembre 2026

### Menus allégés, classeur réglable sur la carte, catégories d'éditeurs

Version mineure : des fonctions nouvelles, deux champs de plus en base
(`categories.publisher`, `userSeries.accueil`) et une migration qui ajoute des
catégories ; rien d'existant ne change de sens.

- **Menus allégés**, dans les sept thèmes et sur le web. Doublons et favoris
  sont des **filtres** de « Mes cartes », plus des entrées de menu. Échanger,
  donner, vendre ou déclarer perdue se fait **depuis la fiche d'une carte**.
  L'historique s'ouvre depuis « Mes cartes », et depuis les Réglages (mobile)
  ou « Mon compte » (web). Sur le web, ces pages restent, rattachées à « Mes
  cartes » qui reste allumée quand on y est.
- **Mobile sans inventaire ni import** : les entrées « bientôt disponible »
  ont disparu ; les Réglages disent que l'inventaire, l'import et les
  sauvegardes sont dans la version complète.
- **Céder une carte sur le mobile** (« Échanger, donner, vendre… » sur la
  fiche) : type, quantité, carte reçue en échange (recherche), prix d'une
  vente (0,10 € par défaut), avec qui, où, commentaire ; un récapitulatif à
  confirmer, puis l'écriture. **Historique** sur le mobile : les lots
  d'ajout et les sorties, chacun annulable en deux touchers.
- **Le classeur se règle depuis lui-même**, dans les sept thèmes : une icône
  palette sur le classeur ouvre « Ce classeur » — couverture et titre,
  **format** des pochettes (3 × 3, 4 × 3, 3 × 4, 4 × 4, 2 × 3, 2 × 2),
  pochettes vides **opaques ou transparentes**. Le format est celui du
  serveur (`userSeries.binder`), plus un 3 × 3 imposé au mobile.
- **Pochettes transparentes sur le mobile** : on voit au travers d'une
  pochette vide la carte de l'autre face (son dos) ou des pages suivantes,
  effacée et floue selon la profondeur — la règle du web (section 9 de
  `CLAUDE.md`), portée dans le noyau. Le dos d'une série (`dos.webp`) est
  fourni par le deck.
- **Classeur de l'accueil** : l'accueil de chaque thème dit le classeur
  affiché et en change d'un toucher (« Choisir le classeur ») ; une étoile
  en fait celui sur lequel l'application s'ouvre. Un seul par collection et
  par compte (`userSeries.accueil`, `PATCH /series/:id { accueil }`), réglable
  aussi dans les réglages d'une série sur le web.
- **Balayer d'une carte à l'autre** : sur la fiche d'une carte, un geste du
  doigt vers la gauche ou la droite passe à la suivante ou à la précédente,
  dans les sept thèmes, en plus des boutons.
- **Craft** : « Ajouter », dans le coin de la page, était coupé.
- **Lisibles par tous**, après un passage de chaque écran des sept thèmes
  (accueil, séries, classeurs, classeur, cartes, fiche, ajout, menu) et des
  feuilles communes, mesuré à chaque fois — débordement, texte coupé ou
  caché sous les commandes, cibles au doigt, contraste, tailles :
  - plus aucun texte sous 11 px ; ce qui faisait 10,5 à 11 px passe à 12 ;
  - des mots simples à la place du jargon du thème là où il portait un
    chiffre ou une action : « 0 chargé à 100 % » devient « aucun complet »,
    « pochettes éteintes » « pochettes vides », « Codes de triche » « Filtres
    et tri », « Select stage » « Choisir un écran », « Stage clear » « Page
    complète », « Chaleur » « Filtres », « Spécimen récolté » « Numéro ou nom
    de la carte »… ;
  - les boutons qui n'étaient qu'une icône disent ce qu'ils ouvrent :
    « Pages » (Mer, Sable), « Filtres » (Mer, Sable), « Menu » sous la
    poignée de Mer ; les menus parlent à la synthèse vocale en clair
    (« Ouvrir le menu » plutôt que « Disjoncteur du menu… ») ;
  - la feuille « Couverture du classeur » débordait de l'écran d'un
    téléphone : le champ du titre l'élargissait ;
  - Plante : la dernière rangée de « Mes cartes » passait sous la barre
    « Filtres et tri » ; Craft : l'icône de l'historique était un disque
    noir, « Le lot » se coupait mal, le menu laissait un grand vide ; quelques
    contrastes juste sous 4,5:1 (Feu, Craft, Arcade) sont remontés.
- **Catégories d'éditeurs** : chaque catégorie a son **éditeur** (The
  Pokémon Company, Konami, Panini, Topps…), saisi dans l'administration,
  journalisé, affiché au choix des collections. La migration
  `categories-2.2.0`, une seule fois, donne son éditeur à Pokémon et crée
  **Yu-Gi-Oh!** (Konami), **Panini** et **Topps**, publiées, sans séries pour
  l'instant ; une catégorie supprimée ensuite ne revient pas.

## 2.1.0 — 20 décembre 2026

### Mobile : sons, vibrations, retour au classeur, beaucoup de cartes

Version mineure : des fonctions nouvelles (sons et vibrations), aucune donnée
ni route du serveur ne change.

- **Sons et vibrations**, dans les Réglages : un volume (0 % = silence),
  quand jouer (page du classeur tournée, changement d'écran, carte ajoutée,
  lot validé), vibrer ou non, et un bouton pour les écouter. **Chaque thème a
  sa voix** — décharge électrique, bruissement de papier, bulle, sable qui
  glisse, crépitement et enclume, papier et tampon, bips 8 bits —, synthétisée
  par le téléphone : aucun fichier de son, rien à télécharger. Un booster
  plein a son son de refus.
- **Retour au classeur** : une carte ouverte depuis un classeur ramenait,
  après une cinquantaine d'écrans, à « Mes cartes » ou « Mes classeurs ». En
  cause, Chrome et le WebView d'Android ne comptent pas plus de 50 entrées
  d'historique. Le retour lit désormais l'historique du navigateur lui-même
  (Navigation API) : la fiche ramène à la page du classeur où l'on a touché
  la carte, même après « carte suivante ».
- **Accueil avec beaucoup de cartes** : la répartition « par nombre
  d'exemplaires » faisait une ligne par quantité, jusqu'à 285 (l'accueil de
  Craft mesurait 11 000 px). Au-delà de 8 exemplaires, elle groupe par
  tranches, les mêmes dans tous les thèmes : 1, 2, 3, 4, 5–9, 10–19, 20–49,
  50–99, 100–199, 200+ (`KB.repartition`). Feu garde ses sept niveaux, sur
  lesquels reposent ses filtres.
- **Grandes valeurs** : « 59 830,79 € » perdait son premier chiffre
  (Électrique) ou débordait (Sable) ; la phrase « la série complète
  vaudrait… » était coupée (Craft).
- **Fiche d'une carte détenue 180 fois** : les marques d'exemplaires sont
  plafonnées (diodes, bâtons…), le nombre écrit dit le reste ; la fiche
  élargissait la page et décalait les écrans suivants.
- **Mes classeurs** : deux classeurs d'une même série portaient le même
  titre ; chacun dit maintenant « Classeur 1 sur 2 », « Classeur 2 sur 2 ».
- Craft : l'icône de la caméra était invisible, et les légendes des pièces
  remarquables passaient sous le bloc suivant.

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
