# Kibôtos · ΚΙΒΩΤΟΣ — l'objectif

> **κιβωτός** — le coffre, l'arche : de chaque espèce, un exemplaire à l'abri.
> Une édition **Cephalo Sophie** (ΚΕΦΑΛΗ ΣΟΦΙΑ), dans la famille de KANTO APLO et de Kýdos.

Ce document dit **où va Kibôtos**. L'architecte du projet en décide ; les
questions ouvertes y restent tant qu'elles n'ont pas reçu de vraie réponse
(voir « Comment nous travaillons » dans `CLAUDE.md`).

On écrit **Kibôtos** dans les textes (ô pour l'oméga, comme Tektôn) et
`kibotos` dans les noms techniques : dépôt, paquet, domaine.

---

## Aujourd'hui : le prototype

Ce dépôt est le **prototype** de Kibôtos : une application locale qui sert à
bien voir **ma** collection de cartes Pokémon — une série (Règne Delta, 103
cartes), mes exemplaires, mes classeurs. Depuis le 17 décembre 2026, il a des
**comptes** : chaque collectionneur y a sa collection, et une administration
prépare et valide le catalogue partagé.

Il a servi à éprouver, sur une vraie collection, ce qu'un collectionneur
attend :

- un **classeur** fidèle au vrai : pochettes, pages, double page, pochettes à
  deux faces qu'on voit au travers ;
- les **niveaux** : faire une série plusieurs fois, sans rien affecter à la main ;
- un **vocabulaire** des compteurs sans ambiguïté : exemplaires, cartes
  différentes, doublons, exemplaires en trop ;
- l'**ajout rapide** par référence (`51/103`), par lots, sur ordinateur comme
  sur téléphone ;
- l'**inventaire** : confronter l'application aux vraies cartes ;
- les **échanges**, dons, ventes et pertes, tous annulables ;
- la **valeur** de la collection ;
- un **modèle d'affichage** qui s'adapte à chaque appareil et se duplique ;
- des **comptes**, des **catégories** (un jeu de cartes chacune) et une
  **administration** à trois rôles, où chaque série est validée par une
  personne nommée avant d'être publiée ;
- une **application mobile** — l'espace collectionneur en sept thèmes, dans
  un navigateur ou en APK Android.

L'interface s'appelle désormais Kibôtos (décision du 17 décembre).

---

## Demain : Kibôtos pour tous les collectionneurs de cartes

> **Objectif : faire de Kibôtos l'application des collectionneurs de cartes,
> quel que soit le jeu, construite sur ce que le prototype a appris.**

Concrètement :

1. **N'importe quelle carte, n'importe quel jeu** — pas seulement Pokémon.
2. **Trouver sa série déjà prête** — le collectionneur ne recopie pas 200
   cartes à la main.
3. **Rien de technique à installer** — ni Docker, ni base de données.
4. **Sa collection sur tous ses appareils**, sans jamais la perdre.
5. **Le soin du prototype** — le classeur, les niveaux, l'ajout rapide,
   le vocabulaire juste.

### Ce qui sépare le prototype du produit

| Sujet | Prototype | Kibôtos |
|---|---|---|
| Public | quelques comptes, sur un ordinateur | tout collectionneur de cartes |
| Jeux | Pokémon ; d'autres jeux possibles par catégories | tous les jeux de cartes |
| Catalogue | récupéré sur PokéCardex, usage privé | sources autorisées, à trouver (Q2) |
| Visuels | copiés de PokéCardex | droits à obtenir, ou photos de l'utilisateur |
| Installation | Docker, MongoDB, Node | rien à installer |
| Téléphone | APK de débogage, serveur en ligne en HTTPS (kibotos.cephalosophie.com) | magasins d'applications, iOS |
| Données | une base sur mon ordinateur | à décider (Q3) |
| Nom | Kibôtos à l'écran | Kibôtos, marque à vérifier (Q6) |

---

## Questions ouvertes

Chaque question reste ici jusqu'à une réponse argumentée de l'architecte. La
réponse — même contraire à la recommandation — passe alors dans
**Décisions**, et la question est retirée.

### Q1. Des cartes seulement, ou aussi des objets ?

Le premier message parlait de « collectionneurs de cartes et d'objets », le
suivant de « collectionneurs de cartes ».

**Pourquoi ça compte.** Tout le prototype repose sur la carte : un numéro dans
une série (`51/103`), une pochette au format 63 × 88, un recto et un verso, un
classeur qu'on voit au travers. **Contre-exemple** : une figurine, une pièce de
monnaie ou un vinyle n'a ni pochette, ni numéro `n/N`, ni dos. Les accepter,
c'est changer le modèle de données et perdre ce qui rend le prototype juste.

**Recommandation** : les cartes seulement pour la première version. Les objets
plus tard, comme un module ou un produit à part.

### Q2. D'où viendront les catalogues ?

**Pourquoi ça compte.** C'est le problème le plus dur de Kibôtos — plus que
l'interface. Le prototype vaut parce que la série est déjà là, mais elle a été
récupérée sur PokéCardex : cela passe pour un usage privé, pas pour un produit
public, car textes, prix et visuels appartiennent à d'autres.
**Contre-exemple** : un joueur de Magic qui installe Kibôtos et ne trouve pas
sa série doit saisir ses cartes une par une — il partira avant la dixième.

**Pistes** : sources sous licence ou API publiques, jeu par jeu (conditions à
lire une par une) ; contributions des utilisateurs ; import de fichiers.
**À trancher avant d'écrire la première ligne du produit.**

**Fait nouveau (20 décembre 2026)** : Kibôtos sera publié et payant (voir
Décisions). Les visuels et les catalogues récupérés deviennent les deux
premiers sujets **bloquants** de `docs/juridique.md` (sujets 1 et 2).

### Q3. Sur l'appareil, ou en ligne ?

**Pourquoi ça compte.** Cela décide toute l'architecture. Le prototype demande
Docker, MongoDB et Node sur un ordinateur : le grand public ne le fera pas.

- **Sur l'appareil** : rien à héberger, pas de compte, données privées par
  défaut — mais synchroniser téléphone et ordinateur devient difficile.
- **En ligne** : synchronisation simple — mais comptes, serveurs, coûts,
  sécurité, RGPD et sauvegardes à votre charge.

**Recommandation** : aucune tant que Q4 n'est pas tranchée.

**Fait nouveau (17 décembre).** Le prototype a désormais des comptes, des
rôles et une API prête pour une application mobile : c'est la charpente d'un
service **en ligne**. Q3 n'est pas tranchée pour autant — rien n'est hébergé,
et le travail fait ne vaut que si la réponse est « en ligne ».

### Q4. Qui paie ?

**Pourquoi ça compte.** Un service en ligne coûte chaque mois — serveurs,
stockage des images, licences de catalogue éventuelles — même sans aucun
utilisateur payant. Gratuit, payant, abonnement, version gratuite limitée : la
réponse décide de Q3.

**Fait nouveau (20 décembre 2026)** : l'architecte veut, un jour, des
**abonnements et des services payants** (voir Décisions). Reste ouvert : ce
qui est gratuit et ce qui est payant, à quel prix. Avant le premier euro :
CGV, rétractation, résiliation « en trois clics », facturation de Google
Play (`docs/juridique.md`, sujets 7 et 9).

### Q5. Votre expérience suffit-elle ?

« Suivre mon expérience » est la bonne base : le prototype en est la preuve.
Mais c'est l'expérience **d'un** collectionneur, **d'un** jeu, **d'une** série.

**Contre-exemples** — ce que d'autres attendront et que le prototype ignore :

- l'**état** de la carte (neuve, jouée, abîmée) et la **gradation** (carte
  notée et mise sous coque par un organisme) ;
- la **langue** et la **variante** (première édition, reverse…) : deux
  exemplaires de « 51/103 » peuvent ne pas valoir la même chose ;
- le **volume** : des milliers de cartes, des dizaines de séries par personne.

**Recommandation** : avant la première ligne du produit, interroger une
dizaine de collectionneurs d'autres jeux et d'autres profils.

### Q6. Le nom est-il libre ?

« Kibôtos » n'a été vérifié que par une recherche rapide sur le web, qui n'a
trouvé aucune application de ce nom. Ce n'est pas une recherche de marque : il
faut consulter l'**INPI** et l'**EUIPO** (classes 9 et 42 pour une
application), puis réserver les domaines et les comptes des magasins
d'applications. En grec, κιβωτός désigne aussi l'arche de Noé et l'arche
d'alliance : une connotation religieuse, à assumer.

### Q7. Que manque-t-il avant d'ouvrir des comptes à d'autres ?

**Pourquoi ça compte.** Les comptes marchent, sur une machine. Ouverts à des
inconnus, sur Internet, il manque encore :

- **mot de passe oublié** : aucun e-mail n'est envoyé ; seul un super
  administrateur peut en reposer un ;
- **HTTPS** : le cookie de session n'est `Secure` qu'avec
  `KIBOTOS_COOKIE_SECURE=1`, derrière un vrai certificat ;
- **RGPD** : un collectionneur exporte sa collection, mais ne peut pas encore
  supprimer son compte lui-même ;
- **sauvegardes** : celle du démarrage s'arrête au-delà de 20 comptes ; il
  faut planifier `npm run backup:full` ou `mongodump` ;
- **montée en charge** : cache et limiteur en mémoire, une seule instance ;
- **visuels** : ceux du catalogue sont publics, brouillons compris.

**Recommandation** : laisser Kibôtos sur `127.0.0.1` tant que ces points ne
sont pas réglés ; aucun ne demande de refaire la base.

**Fait nouveau (18 décembre).** L'architecte a mis Kibôtos en ligne,
<https://kibotos.cephalosophie.com> : la recommandation est levée par sa
décision. **HTTPS est réglé** (Let's Encrypt, cookie `Secure`). Restent
ouverts, et désormais exposés à Internet :

- **l'inscription est libre** (`KIBOTOS_SIGNUP` vaut `open` par défaut) :
  n'importe qui peut créer un compte et importer une série de 400 Mo sur un
  serveur partagé avec d'autres applications. `KIBOTOS_SIGNUP=closed` dans
  `/opt/kibotos/.env` la réserve au super administrateur ;

  **Réponse de l'architecte (19 décembre)** : l'inscription **reste
  ouverte**, avec une limite de **3 classeurs par compte**, réglable dans
  l'administration. C'est fait (2.0.6). **Reste ouvert** : cette limite borne
  « Mes séries », pas l'espace disque. Contre-exemple : un compte peut encore
  importer jusqu'à 200 séries privées (`KIBOTOS_MAX_PRIVATE_SERIES`), de
  400 Mo chacune, sans en suivre aucune — de quoi remplir le disque que
  partagent kydos, mantis et les autres. **Réglé (2.8.0)** : les visuels d'un
  compte ont un plafond d'espace (`KIBOTOS_MAX_STORAGE_MB`) ;
- mot de passe oublié, montée en charge, visuels publics : inchangés ;
- **suppression de son compte : réglée (2.8.0)**, dans l'application, sur le
  web et par la page publique que Google Play exige ;
- **sauvegardes : réglées en partie (2.8.0)**. Une copie complète par jour,
  30 gardées, mais sur le même disque que la base : un disque perdu emporte les
  deux. Il manque une copie ailleurs ;
- l'authentification de **MongoDB n'est pas activée** sur ce serveur : elle
  concerne toutes ses applications, pas Kibôtos seul.

### Q8. Sept thèmes mobiles : chaque écran à écrire sept fois ?

**Pourquoi ça compte.** L'application mobile garde les sept maquettes telles
quelles : chacune a son menu, son classeur, ses filtres, son geste. Ce qui est
commun (connexion, Réglages, données, écritures) est écrit une fois, dans le
noyau ; mais **chaque écran propre à un thème s'écrit sept fois**.

Contre-exemples concrets :

- un écran **Doublons** sur téléphone, demandé un jour, serait à dessiner et à
  brancher **sept fois** — dans le prototype web, il s'écrit une fois ;
- une correction de comportement commun aux fiches (le bouton favori, par
  exemple) a dû être reprise dans les sept `app.js` ;
- les sept thèmes supposent des numéros de carte **contigus** (1 à N) : une
  série aux numéros à trous ou à lettres (« TG01 ») demandera une reprise
  dans chacun.

Trois issues possibles :

1. **garder les sept thèmes complets** — le coût de chaque écran est ×7, pour
   toujours ;
2. **écrans partagés, thèmes en habillage** : une seule structure d'écrans,
   les thèmes ne changeant que couleurs, polices, icônes et quelques
   ornements ; on perd les menus et classeurs propres à chaque thème ;
3. **en retenir un** (ou deux) quand le choix sera fait, comme prévu à
   l'origine des maquettes.

**Recommandation** : 2 ou 3 avant d'ajouter un écran mobile de plus ; tant
qu'aucun écran ne s'ajoute, les sept tiennent.

**Fait nouveau (18 décembre 2026)** : le lecteur de cartes par caméra a été
écrit **une fois**, dans le noyau, et habillé par les sept thèmes avec des
variables CSS, une icône et le branchement sur leur lot — une quinzaine de
lignes par thème. C'est l'issue 2 appliquée à un composant : elle marche pour
ce qui se pose *dans* un écran ; elle ne dit rien encore des écrans entiers.

**Fait nouveau (19 décembre 2026)** : les classeurs par niveau et leurs
couvertures (2.0.5) confirment les deux faces de la question. Ce qui tient
dans le noyau — l'étagère calculée (`K.classeurs`), la vue d'un niveau, le
booster, l'éditeur de couvertures dans les Réglages — s'est écrit une fois.
Mais chaque thème a dû reprendre son étagère, son lot et ses boutons +, et
la **mise en page** des couvertures (bandeau, tranche, centrée), offerte sur
le web, n'a pas été portée sur mobile : elle aurait demandé sept dessins de
plus. C'est le coût ×7 de l'issue 1, payé cette fois par une fonction absente.

---

## Décisions

| Date | Décision | Raison |
|---|---|---|
| 2026-12-15 | Le projet s'appelle **Kibôtos** (κιβωτός) | l'arche qui garde un exemplaire de chaque espèce : l'image même de la collection |
| 2026-12-15 | Cette application est le **prototype** de Kibôtos ; le produit suivra l'expérience acquise avec lui | éprouver les idées sur une vraie collection avant de bâtir le produit |
| 2026-12-15 | Kibôtos s'adresse aux **collectionneurs de cartes** | le périmètre exact — objets ou non — reste ouvert (Q1) |
| 2026-12-15 | Le prototype n'est pas modifié pour le renommage ; seuls les documents changent | décision de l'architecte |
| 2026-12-15 | Kibôtos appartient **entièrement à Cephalo Sophie** ; le dépôt est `CephaloSophie/kibotos`, privé | propriété de la société, pas d'un compte |
| 2026-12-15 | Tous les commits et tous les push sont **à l'architecte** : faits par lui, ou par Claude sur sa demande explicite, toujours à son nom | responsabilité légale ; Claude ne signe jamais |
| 2026-12-17 | Kibôtos devient **multi-utilisateur** : comptes, sessions, chaque donnée de collection rattachée à un compte | demande de l'architecte ; lève la règle « pas d'authentification » du prototype |
| 2026-12-17 | Un niveau **catégorie** au-dessus des séries (Pokémon, One Piece, Dragon Ball, football…), créé par le seul super administrateur ; chaque collectionneur choisit les siennes | demande de l'architecte |
| 2026-12-17 | Trois rôles d'administration — contributeur, administrateur, super administrateur — et une **validation assignée à une personne nommée** ; nom, date et heure sur chaque modification | demande de l'architecte |
| 2026-12-17 | L'administration est une **application à part** (`/admin`), hors de l'application mobile | demande de l'architecte |
| 2026-12-17 | Un collectionneur peut importer **sa propre série**, privée, et exporter ou importer ses **classeurs** | demande de l'architecte |
| 2026-12-17 | L'API est servie aussi sous `/api/v1`, avec jeton, pour la **future application mobile** des collectionneurs | demande de l'architecte : la prendre en compte sans la faire |
| 2026-12-17 | L'interface prend le nom **Kibôtos** ; lève la décision du 15 décembre (« seuls les documents changent ») | demande de l'architecte : « le nom de l'application est kibtos » |
| 2026-12-17 | Les données du prototype appartiennent au compte **`ameur`**, collectionneur et super administrateur | demande de l'architecte |
| 2026-12-17 | L'**application mobile** reprend les **sept maquettes** comme thèmes, choisis et changés dans ses Réglages ; Capacitor pour Android, et lançable dans un navigateur ; aucune administration | demande de l'architecte ; le coût de sept thèmes reste ouvert (Q8) |
| 2026-12-18 | Le mobile ne propose **que l'espace collectionneur** : ni écran ni lien vers l'administration, et le serveur la refuse à `/api/v1` et à toute session mobile, super administrateur compris | demande de l'architecte |
| 2026-12-18 | Kibôtos est **en ligne** sur `kibotos.cephalosophie.com`, sur le serveur de Cephalo Sophie, à côté de ses autres applications, avec la base locale recopiée ; l'APK vise ce serveur ; une **version** unique (2.0.4) s'affiche partout | demande de l'architecte ; lève la recommandation de Q7 (« rester sur 127.0.0.1 »), dont les autres points restent ouverts |
| 2026-12-19 | **Série 30ᵉ Anniversaire** au catalogue (191 cartes, prix Cardmarket, booster de 5) et **6 000 boosters simulés** au compte de l'architecte, identiques en local et en ligne ; source TCGdex, pas PokéCardex (son `robots.txt` exclut les robots d'Anthropic) | demande de l'architecte ; ses réponses : son propre compte malgré le mélange avec sa vraie collection, seule la série et la simulation rendues identiques, 6 000 boosters de 5 cartes |
| 2026-12-19 | Sur mobile, **« Mes séries » et « Mes classeurs » sont deux écrans** dans les sept thèmes ; la couverture de **chaque** classeur se choisit ; le retour d'une carte agrandie ramène à la page d'où on l'a ouverte ; **la mise en ligne part de `main` sur GitHub**, une tâche par commit au nom de l'architecte ; version **2.0.6** | demande de l'architecte : « dans mes séries je peux avoir plusieurs, dans mes classeurs je peux avoir plusieurs » ; « tu mets à jour à la fin les apps dans le serveur depuis le main sur GitHub » |
| 2026-12-19 | L'**inscription reste libre** en ligne ; chaque compte tient au plus **3 classeurs** dans « Mes séries » par défaut, réglable dans l'administration (défaut, et compte par compte) | réponse de l'architecte à Q7 |
| 2026-12-19 | **Booster par série** : l'administration règle le nombre de cartes d'un lot (1 à 50, 50 par défaut, Règne Delta 10) et si une carte répétée compte ; une série faite N fois = **N classeurs**, une carte n'en garnit jamais deux (priorité automatique, sans reprise) ; 24 couvertures, titre, informations et mise en page choisis par le collectionneur ; sur mobile, la mise en page reste celle du thème ; version **2.0.5** | demande de l'architecte ; réponses aux trois questions (lot 1–50, exemplaires automatiques, couvertures complètes) |
| 2026-12-18 | **Lecteur de cartes par caméra** dans l'écran Ajouter du mobile ; chaque carte reçoit un identifiant `DLR-fr-007/103` (comme imprimé, pour toutes les séries) ; Tesseract.js d'abord, ML Kit seulement si les essais réels le demandent ; ajout automatique avec « Annuler » ; cartes à la suite, une seule traitée à l'écran ; pas de caméra en HTTP sur téléphone | demande et réponses de l'architecte (Q1 à Q8 de `mobile/LECTEUR.md`) |
| 2026-12-20 | **Menus allégés** (2.2.0) : doublons et favoris sont des **filtres** de « Mes cartes » ; échanger, donner, vendre ou déclarer perdue se fait **sur la fiche d'une carte** ; l'historique s'ouvre depuis « Mes cartes » et « Mon compte » (web) ou les Réglages (mobile), jamais du menu principal ; ni inventaire ni import sur le mobile. Les pages web de ces fonctions restent, sans entrée de menu | demande de l'architecte (« doublon, favoris sont des filtres… historique n'est pas un menu principal ») ; ses réponses : « sur la carte », « accessibles depuis le filtre » |
| 2026-12-20 | Chaque **catégorie a son éditeur** (The Pokémon Company, Konami, Panini, Topps…), géré dans l'administration ; **Yu-Gi-Oh!, Panini et Topps** sont créées, publiées et vides ; Pokémon n'est qu'une catégorie parmi d'autres | demande de l'architecte ; ses réponses : « éditeur par catégorie », « créer les catégories » |
| 2026-12-20 | Le **classeur se règle depuis lui-même** dans les sept thèmes (couverture, titre, format 2 × 2 à 4 × 4, pochettes vides opaques ou transparentes), et l'accueil du mobile a son **classeur préféré** (un par collection) | demande de l'architecte |
| 2026-12-20 | **Lecteur de cartes 2.3.0** : un seul cadre, une rafale de 6 images dès qu'une carte y entre, la carte ajoutée aussitôt (« +1 ») et montrée en grand avec Confirmer et Annuler, des consignes par couleurs et gestes ; **ML Kit sur le téléphone** (Q10 de `docs/identification-des-cartes.md` tranchée : le téléphone) ; Q9 de `mobile/LECTEUR.md` sans objet | demande de l'architecte ; le choix de ML Kit lui a été délégué (« choisir un autre OCR »), puis confirmé à l'essai : « expérience impeccable » |
| 2026-12-20 | Kibôtos sera **publié au grand public**, avec un jour des **abonnements et des services payants** : ce n'est plus un outil personnel. Ce qui peut l'empêcher est suivi dans **`docs/juridique.md`**, un sujet par titre, barré une fois résolu, jamais effacé | réponse de l'architecte : « ce n'est plus pour mon usage personnel depuis un moment, je voulais la publier » |
| 2026-12-20 | Les **mesures d'usage que ML Kit envoie à Google** (jamais les images) sont **déclarées à Google Play et aux utilisateurs** ; un utilisateur qui **refuse** n'a pas la lecture par la caméra et garde la **saisie du numéro au clavier** | réponse de l'architecte : sa seule inquiétude est une limite d'usage ou un empêchement à publier ; aucune n'a été trouvée (`docs/juridique.md`, sujet 4, où restent les points à confirmer) |
| 2026-12-21 | **Huit catégories pour tester** : Dragon Ball, One Piece, Magic et Lorcana s'ajoutent, et Yu-Gi-Oh! reçoit ses séries. Les deux séries les plus récentes de chaque jeu, avec leurs visuels, sont au catalogue, plus neuf classeurs simulés au compte `ameur`. Ce sont des **données de test**, pour deux personnes, non exposées au grand public. Pas de football : il n'existe ni liste officielle ni visuel autorisé | demande de l'architecte ; ce que chaque source interdit (One Piece, Dragon Ball : toute reproduction ; Magic : tout accès payant et toute retouche des visuels) est dans `docs/juridique.md`, à résoudre ou à retirer avant de publier |
| 2026-12-21 | **L'inscription ouverte n'est pas un sujet** : tous les comptes du serveur sont l'architecte et son testeur ; une autre personne inscrite est forcément un testeur, et ses données sont des données de test | réponse de l'architecte à la proposition de fermer l'inscription pendant les tests |
| 2026-12-21 | **Les cartes des éditeurs servent de référence**, pour identifier une carte scannée et montrer chaque série telle que l'éditeur la présente. Aucune information de carte n'est vendue ni réservée à certains utilisateurs comme un avantage, Magic compris. Rien n'est retouché, modifié, traduit ou caché, et rien n'est ajouté ni retiré | réponse de l'architecte sur Magic (pas d'accès payant, pas de retouche) et sur Bandai. Restent à faire : les filtres que l'application pose encore sur les visuels ; l'autorisation de reproduire, à vérifier avant de publier (`docs/juridique.md`) |
| 2026-12-22 | **La vitrine** remplace l'écran de connexion à `/` pour les visiteurs sans session : Kibôtos présenté comme un **classeur qu'on feuillette** (couverture, page 0 = se connecter et créer un compte sur le carton noir mat, intercalaires de couleur pour menu, dos « Cephalo Sophie, la maison de Kibôtos » avec le lien vers cephalosophie.com), en français et en anglais, une seule page sur téléphone ; les sept thèmes mobiles simulés sur le classeur Règne Delta, pochettes transparentes, **cartes floutées réduites à des couleurs** ; version **2.4.0** | demande de l'architecte ; les choix lui ont été délégués (« tu prends toujours la solution recommandée ») : des **simulations dessinées** plutôt que des captures, qui publieraient les visuels et les noms des cartes ; `/decouvrir` pour revoir la vitrine une fois connecté |
| 2026-12-23 | **L'administration quitte Kibôtos** pour un **back-office** à part (`backoffice/`), avec sa base, ses comptes, l'interface et le menu de celui de Kýdos ; un module par répertoire, TypeScript ; il parle à Kibôtos par un canal de service, chacun seul écrivain de ses données ; version **2.5.0** | demande de l'architecte ; les choix lui ont été délégués (« tu choisis la réponse recommandée ») |
| 2026-12-23 | **Économie** : classeurs du compte gratuit limités en nombre et en cartes, scans par jour, VIP, diamants gagnés à l'ouverture de Kibôtos (**une fois par jour**, pas à chaque connexion : se reconnecter en boucle en fabriquerait), convertibles en classeur ; boutique d'offres et de plans ; intégrations AdMob, Google Play et App Store réglées dans le back-office | demande de l'architecte. Restent à écrire dans l'application mobile : l'achat en euros et l'affichage des annonces ; à trancher : la compatibilité avec la décision du 21 décembre et avec Magic (`docs/juridique.md`, sujet 13) |
| 2026-12-23 | **Refonte de toutes les parties** (serveur, web, vitrine, back-office) à comportement égal, avec **cinq environnements** (`local`, `dev`, `test`, `recette`, `prod`), des frontières entre couches vérifiées par la machine, un contrôle unique (`npm run check`) et l'intégration continue ; version **2.6.0** | demande de l'architecte ; les choix lui ont été délégués. L'application mobile n'était pas dans la demande : inchangée. La recette est prête, mais n'est pas installée sur le serveur partagé |
| 2026-12-30 | **Trois objectifs par série** — set principal, master set, master ultra set —, réglés dans le back-office carte par carte et tirage par tirage ; pourcentage et cartes à trouver par objectif, sans changer aucun compteur existant ; posés sur Règne Delta (103, 228, 234) et 30ᵉ Anniversaire (128, 158, 191). La **bibliothèque** du mobile défile à l'horizontale, se filtre, et un classeur se marque d'un **cœur**. Un **rideau** au thème choisi cache la caméra pendant l'analyse d'une carte ; version **2.7.0** | demande de l'architecte ; les choix lui ont été délégués (« je te fais confiance absolue pour choisir ») : **une pochette reste une carte** (une reverse manquante se marque, elle n'occupe pas une seconde pochette) ; un exemplaire non précisé vaut le tirage standard ; le cœur pour un classeur, l'étoile restant au classeur de l'accueil ; aucune définition officielle n'existant, tout se corrige dans le back-office |
| 2026-12-31 | **`mainV2`** : la 2.6.0 de l'architecte et les trois fonctions ci-dessus réunies, écrites dans son architecture ; `main` reste à sa place, l'architecte la fait avancer quand il veut ; version **2.7.0** | demande de l'architecte : « tu peux lancer une branche mainV2 où tu merges toutes les branches réalisées », toutes les décisions déléguées |
| 2026-12-31 | **2.8.0 : ce qui manquait pour d'autres que l'architecte.** Écritures d'un compte l'une après l'autre (des exemplaires se perdaient) ; tirage choisi à l'ajout et à l'échange ; suppression de son compte ; accord avant le lecteur de Google ; licences ; copie de la base chaque jour ; plafond d'espace par compte ; dépendances à jour ; sept thèmes mobiles testés | demande de l'architecte : « tu fais ton max pour que ce projet soit parfait », choix délégués : compte supprimé **aussitôt**, sans délai de repentir (mot de passe et identifiant exigés) ; copies gardées 30 jours ; la reverse n'est jamais devinée par la caméra, « Standard » est proposé et le joueur corrige |
| 2026-12-31 | **2.9.0 : le classeur de Kibôtos est celui de l'étagère.** Format jusqu'à 6 × 6, feuilles, tomes, couleur exacte, reverses à part, cartes rangées à la main, classeur par classeur ; sur le téléphone, deux pages couché et une debout, d'une icône ou de lui-même ; tous les classeurs d'un coup, rangés par emplacement ; un carnet d'échange et un scan « Vérifier » qui marchent sans réseau | demande de l'architecte : « un classeur identique au classeur physique », « comme les vidéos dans YouTube », « 2 classeurs ainsi que 500 », « un scan autre que le scan actuel » ; choix délégués : **l'icône tient jusqu'à ce que le téléphone soit tourné dans ce sens** ; « en trop » veut dire **une fois les classeurs garnis**, reverses demandées comprises ; « Vérifier » **ne compte aucun scan du jour** ; les cartes gardées sur le téléphone **s'effacent à la déconnexion** ; une pochette reste une carte tant qu'on ne demande pas ses reverses à part |
| 2027-01-01 | **2.10.0 : la vitrine montre de vraies cartes et la vraie application.** Un classeur à pochettes noires, posé sur une table dont la couleur change avec la section ; on y sort une carte, on y finit une page, on y voit les sept thèmes filmés, debout et couchés. **Lève** le choix du 22 décembre de ne publier que des couleurs | demande de l'architecte : « des images des classeurs vrais, sans flouter les images des cartes », « un design extra ». Choix délégués : des **films de l'application** plutôt que des GIF (bien plus légers à qualité égale, et ils se mettent en pause) ; une seule disposition pour téléphone et tablette debout ; une collection de démonstration, jamais celle de l'architecte. **Réserve de Claude** : publier ces visuels sans accord de l'éditeur est le point le plus exposé du projet ; l'avis d'un avocat est à prendre avant la mise en ligne (`docs/juridique.md`, sujet 1) |
