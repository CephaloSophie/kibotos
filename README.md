# Kibôtos · ΚΙΒΩΤΟΣ

> **κιβωτός** — le coffre, l'arche : de chaque espèce, un exemplaire à l'abri.
> Une édition Cephalo Sophie.

**Ce dépôt est le prototype de Kibôtos** : la gestion personnelle d'une
collection de cartes Pokémon — séries suivies, cartes possédées, manquantes,
doublons, favoris, étiquettes, vérification et ajout rapide par référence
(« 51/103 »). Tout tourne en local, sans service externe. Chaque
collectionneur a son compte et ne voit que sa collection ; un **back-office**,
application à part, prépare et valide le catalogue partagé, règle les comptes
et tient la boutique ([sa documentation](docs/backoffice/README.md)).

Kibôtos, le produit à venir, s'adressera à **tous les collectionneurs de
cartes**. Son objectif, ce qui le sépare du prototype et les questions encore
ouvertes sont dans **[OBJECTIF.md](OBJECTIF.md)**.

L'interface s'appelle Kibôtos ; le dossier, le paquet et la base gardent
l'ancien nom (`pokemon`, `pokedex-collection`, `pokedex`).

---

## Démarrer

Kibôtos **2.0.6** est en ligne : <https://kibotos.cephalosophie.com> (l'application,
`/mobile/` pour l'application mobile dans un
navigateur). Pour le faire tourner sur cet ordinateur :

```bash
npm install     # dépendances serveur + front
npm start       # base, import initial, compilation du front, serveur
```

**Premier lancement** : créez votre compte, une fois pour toutes.

```bash
npm run setup:admin -- --username ameur --display-name Ameur
```

Le mot de passe est demandé sans écho (ou lu dans `KIBOTOS_ADMIN_PASSWORD`,
entre apostrophes simples s'il contient un `$`). Le même script rattache à ce
compte toutes les données sans propriétaire, celles du prototype comprises ;
relancé, il ne refait rien.

Puis ouvrez **http://127.0.0.1:4000**.

**Le back-office**, avec ses propres comptes :

```bash
npm run backoffice:init      # une fois : les clés, dans les deux .env ; relancer Kibôtos ensuite
npm run backoffice:install   # une fois
BACKOFFICE_ADMIN_PASSWORD='…' npm run backoffice:admin -- --username ameur
npm run backoffice           # http://127.0.0.1:4050
```

`npm start` fait tout le travail :

1. vérifie que MongoDB répond, et le démarre via Docker au besoin ;
2. au premier lancement, importe les JSON présents dans `data/` ;
3. compile le front s'il a changé ;
4. lance le serveur, qui sert l'API, les visuels et l'interface sur un seul port.

En développement, `npm run dev` lance l'API et Vite avec rechargement à chaud
(interface sur le port 5173, API proxifiée).

### Avec PM2

```bash
npm run pm2:start    # Kibôtos et son back-office en tâche de fond, relancé s'il s'arrête
npm run pm2:restart  # relance après une mise à jour du code
npm run pm2:status   # état
npm run pm2:logs     # journaux en direct, copiés dans logs/
npm run pm2:stop     # arrêt
```

PM2 est installé avec le projet (`npm install`) ; sa configuration est dans
`ecosystem.config.cjs`. `npm run pm2:test` lance la base de test sur le port
4100, avec ses visuels privés dans `storage-test/`. Pour relancer Kibôtos au
démarrage de l'ordinateur : `npx pm2 startup`, puis `npm run pm2:save`.

Une seule instance, volontairement : le cache et le limiteur de connexions
vivent en mémoire.

### Configuration

Tout est dans `.env` :

```ini
MONGO_URL=mongodb://127.0.0.1:27019
MONGO_DB=pokedex
PORT=4000
HOST=127.0.0.1
```

Réglages facultatifs, avec leur valeur par défaut :

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `KIBOTOS_SIGNUP` | `open` | `closed` : les comptes se créent depuis le back-office |
| `KIBOTOS_SESSION_DAYS` | `30` | durée d'une session, prolongée à chaque usage |
| `KIBOTOS_COOKIE_SECURE` | `0` | `1` derrière HTTPS |
| `KIBOTOS_ALLOWED_ORIGINS` | Vite (5173) | origines admises pour une écriture par cookie |
| `KIBOTOS_TRUST_PROXY` | `loopback` | derrière un proxy (nginx…) |
| `KIBOTOS_LOGIN_MAX` · `KIBOTOS_LOGIN_WINDOW_MIN` | `10` · `15` | tentatives de connexion par adresse et par fenêtre |
| `KIBOTOS_MAX_PRIVATE_SERIES` · `KIBOTOS_MAX_IMAGE_MB` | `200` · `8` | plafonds des séries privées |
| `KIBOTOS_STORAGE_DIR` | `storage/` | visuels des séries privées |
| `KIBOTOS_AUTO_BACKUP_MAX_USERS` | `20` | au-delà, plus de sauvegarde par compte au démarrage |
| `KIBOTOS_APP_ORIGINS` | `http://localhost`, `https://localhost`, `capacitor://localhost` | origines de l'application mobile native admises par CORS (jeton, jamais de cookie) |
| `KIBOTOS_MEDIA_SECRET` | tiré au démarrage | clé des liens signés vers les visuels privés ; à fixer pour qu'ils survivent à un redémarrage |

Le port **27019** est volontairement distinct du 27017 : une autre instance de
MongoDB tourne déjà sur cette machine, et la base de ce projet reste isolée
(conteneur et volume dédiés). Pour utiliser une instance existante, changez
`MONGO_URL`.

> `docker-compose.yml` utilise `mongo:7` et le réseau de l'hôte : `mongo:8`
> refuse de démarrer sur les noyaux Linux ≥ 6.19, et les ports publiés par
> Docker ne sont pas routés sur cette machine.

### Commandes utiles

| Commande | Effet |
| --- | --- |
| `npm start` | Lance tout (production locale) |
| `npm run dev` | API + Vite en rechargement à chaud |
| `npm run db:up` / `db:down` | Démarre / arrête MongoDB |
| `npm test` | Tests d'API, sur une base jetable supprimée à la fin |
| `npm run setup:admin -- --username <id>` | Crée le premier compte de Kibôtos et lui rattache les données du prototype |
| `npm run backoffice` · `backoffice:init` · `backoffice:admin` | Le back-office : lancer, préparer les clés, créer un membre |
| `npm run backup` | Une sauvegarde par compte dans `backups/` |
| `npm run backup:full` | Toute la base (EJSON) dans `backups/raw/` |
| `npm run backups` | Liste les sauvegardes existantes |
| `npm run restore -- backups/<fichier>.json --user <id>` | Recharge une sauvegarde sur un compte (`--replace` pour repartir de zéro) |
| `npm run seed` | (Ré)importe les JSON de `data/` |
| `npm run build` | Compile le front |
| `npm run mobile:install` | Installe Capacitor pour l'application mobile |
| `npm run mobile:sync` | Recopie `mobile/app/www` dans le projet Android |
| `npm run mobile:android` | Construit l'APK Android de débogage (Java 21 : `JAVA_HOME=/opt/android-studio/jbr`) |
| `npm run mobile:serveur -- <adresse>` | Le serveur que l'APK joint d'elle-même |
| `npm run version:set -- 2.0.7` | Écrit la version partout (web, back-office, mobile, Android) ; `version:check` dit où elle diverge |
| `npm run deploy` | Met en ligne `origin/main` (ce qui est sur GitHub) sur kibotos.cephalosophie.com (`deploy/README.md`) ; `-- --essai` pour voir sans rien changer |
| `npm run scrape -- --from 26642 --to 26782 --set 103` | Récupère une série depuis PokéCardex |

---

## Comptes, collections et back-office

**Un compte par collectionneur.** Chacun ne voit que ses cartes, ses favoris,
ses lots, ses échanges et ses pointages. *Mon compte* change le nom affiché,
le mot de passe, montre les appareils connectés et en déconnecte un.

**Des collections par jeu.** Les séries sont rangées en **catégories** —
Pokémon, One Piece, Dragon Ball, football… À la première connexion, on choisit
ce qu'on collectionne ; on en ajoute à tout moment. Le sélecteur en tête de la
navigation passe de l'une à l'autre ; *Toutes mes collections* les réunit.

**Des séries privées.** *Importer / sauvegarder* → *Ma propre série* : une
série importée par un collectionneur n'est visible que de lui, visuels
compris.

**Inscription libre, classeurs comptés.** Chacun peut créer son compte ; il
tient un nombre limité de **classeurs** dans *Mes séries* (3 sans réglage) — une
série suivie faite trois fois en prend trois. Le back-office règle ce nombre et
combien de cartes chacun contient. Rien n'est retiré à un compte qui dépasse sa
limite : il ne peut simplement plus en ajouter.

**Des diamants et une boutique.** Ouvrir Kibôtos rapporte des diamants, une fois
par jour ; ils s'échangent contre un classeur, des jours VIP ou des scans. Rien
ne s'achète encore en euros.

**Un booster par série.** Le back-office règle, série par série, combien de
cartes un lot d'ajout accepte avant validation (1 à 50, 50 sans réglage ;
Règne Delta : 10) et si une carte saisie deux fois compte deux fois. Le
propriétaire d'une série privée règle le sien. Le serveur refuse un lot trop
lourd, même si l'écran l'a laissé passer.

**Des classeurs qui voyagent.** Depuis une série, l'icône *Exporter mon classeur* donne
un fichier `kibotos-binder/1` : les réglages du classeur et les cartes
possédées (et la série elle-même si elle est privée). *Importer / sauvegarder*
→ *Un classeur* le recharge, sur ce compte ou un autre ; le recharger deux
fois ne double rien.

**Le back-office** est une application à part, avec sa base et ses comptes : un
collectionneur n'y entre pas, et aucune adresse publique de Kibôtos
n'administre. Les rôles de l'équipe :

| Rôle | Ce qu'il fait |
| --- | --- |
| Contributeur | prépare des séries — saisie carte par carte ou import JSON avec visuels en base64 — et propose des catégories ; les envoie en validation |
| Administrateur | valide ou refuse les séries qu'on lui assigne |
| Super administrateur | crée les catégories, fixe les prix, publie directement, gère les joueurs, la boutique, les intégrations et l'équipe |

Une série préparée part en validation **chez une personne précise**, de rang
supérieur, qui la valide (elle est alors publiée pour tous) ou la refuse avec
un commentaire. Chaque modification porte **le nom de son auteur, la date et
l'heure** ; le *Journal* garde le détail avant → après.

L'éditeur de séries liste les cartes par pages, avec recherche (nom, numéro,
illustrateur), filtre par rareté, *sans visuel*, *sans prix*, et des lignes
qui se **déplient** pour modifier la carte.

---

## Ce que fait l'application

**Séries** — chaque série importée peut être *suivie* : les séries suivies
alimentent le tableau de bord, le sélecteur de la fenêtre d'ajout et les
statistiques de progression. Les autres restent consultables sans encombrer.

**Comment les cartes sont comptées** — le même vocabulaire partout dans
l'application, avec ces définitions :

| Mesure | Ce qu'elle compte |
| --- | --- |
| **Exemplaires au total** | toutes les cartes détenues, doublons compris : une carte possédée en 2 exemplaires en apporte 2 |
| **Cartes différentes** | les références distinctes possédées — c'est elle qui donne le pourcentage de complétion |
| **En un seul exemplaire** | les cartes détenues une seule fois |
| **En double ou plus** | les **exemplaires** des cartes détenues au moins deux fois, tous comptés |
| **Manquantes** | les cartes de la série encore absentes de la collection |

Exemple : 5 exemplaires de la carte X1, 8 de X5, 3 de X7, 9 de X11, plus
6 cartes en un seul exemplaire. L'application affiche **25 en double ou plus**
(5 + 8 + 3 + 9) répartis sur **4 cartes**, **6 en un seul exemplaire**,
**10 cartes différentes** et **31 exemplaires au total**.

Les deux égalités tenues par le serveur :

```
exemplaires au total = en un seul exemplaire + en double ou plus
cartes différentes   = en un seul exemplaire + cartes en double ou plus
```

Ces compteurs sont stockés par série et recalculés à chaque modification ; la
route `POST /api/stats/recompute` les reconstruit entièrement si besoin, et le
serveur le fait tout seul au démarrage s'il détecte des compteurs d'une version
antérieure.

**Mes séries** — la page qui compte au quotidien : les séries réellement
collectionnées, rangées par défaut comme des **classeurs sur une étagère** —
chacun avec sa **couverture**, son titre et sa progression ; un clic ouvre le
classeur. Une série faite deux fois, ce sont **deux classeurs** : l'étagère
repliée en montre un, marqué ×2 ; dépliée (*Un classeur par fois*), elle les
montre tous, chacun à sa couverture. Une carte ne garnit jamais deux classeurs
à la fois — le premier exemplaire va au premier, le deuxième au second.

**Les couvertures** se règlent dans les réglages de la série, classeur par
classeur : vingt-quatre au choix — seize couleurs et huit matières (or,
argent, cuir, kraft, carbone, holographique, denim, marbre) —, un **titre
libre** (par défaut le nom du classeur, sinon celui de la série), les
**informations affichées** (nom de la série, code, pourcentage, cartes, nombre
de fois, valeur) et la **mise en page** : classique, bandeau, tranche ou
centrée. Toutes sont mesurées pour rester lisibles. La vue
**Liste** donne pour chacune sa progression, un aperçu de ses cartes, et
un accès direct à la grille ou au classeur. Repliée, chaque série tient sur une
ligne et affiche **combien de fois vous la faites** (`×3`). Dépliée — bouton
*Détailler chaque fois* — chaque fois devient sa propre entrée, avec son nom et
sa progression.

**Faire une série plusieurs fois** — un collectionneur qui possède beaucoup de
doubles refait la série une deuxième, une troisième fois. L'application le
gère par **niveaux** :

- le **niveau N** d'une série, c'est la série garnie avec les cartes que vous
  détenez **au moins N fois** ;
- **la priorité est automatique** : le premier exemplaire d'une carte garnit la
  série n° 1, le deuxième la n° 2, le troisième la n° 3. Rien à affecter à la
  main — vous ajoutez vos cartes comme d'habitude ;
- dans une série, une pastille par fois (`1ʳᵉ fois 83/141`, `2ᵉ fois 50/141`…)
  bascule l'affichage entier — grille, filtres, compteurs et classeur ;
- les niveaux se déduisent des quantités : **vos saisies antérieures
  alimentent les niveaux sans aucune reprise de données** ;
- l'application signale les niveaux que vous *pourriez* faire au vu de vos
  doubles, même si vous ne les avez pas déclarés.

**Les noms** — le nom officiel d'une série vient de l'import : il est toujours
affiché et n'est pas modifiable, c'est la référence. À côté, vous posez vos
propres noms : un **surnom** pour la série (« Mon classeur du salon »), et un
**nom par fois** (« Ma vitrine », « Les échanges »). Ces noms n'entrent dans
aucun calcul. Seule une **série personnelle**, que vous avez créée, peut être
renommée pour de bon.

**La vue classeur** — une série présentée comme le classeur posé à côté de
vous, pour comparer page par page :

- **format des pochettes** au choix : 3 × 3, 4 × 3, 4 × 4, 3 × 5, 4 × 5,
  2 × 2, 2 × 3 ;
- **une page ou double page** ; en double page, l'écran reproduit un classeur
  ouvert, anneaux au milieu ;
- les **couvertures** sont respectées : la page 1 est seule à droite, le carton
  de couverture à sa gauche ; si la dernière page tombe à gauche, c'est le dos
  du classeur qui ferme la double page ;
- navigation **page à page**, saut à une **page exacte**, et saut à la **page
  qui contient une carte précise** (par numéro ou par nom, qu'elle soit
  possédée ou manquante) ;
- boutons **Manquante ‹ ›** pour sauter directement à la prochaine page qui a
  encore un trou ;
- un clic ouvre la fiche, la loupe montre le visuel en grand ;
- le format choisi est mémorisé par série.

**Plein écran** — il ne reste que le classeur : les réglages, les repères et la
légende disparaissent, la planche se cale exactement sur la fenêtre et il n'y a
**rien à faire défiler**. Un bandeau rappelle la série et la page. Sur
téléphone, une seule page à la fois, une barre « ‹ Page N sur M › » aux boutons
larges, et le **balayage du doigt** pour tourner.

**Feuilleter** — les flèches de page sont **au milieu du classeur**, dans la
reliure, là où on met les doigts sur un vrai classeur ; deux flèches flottantes
restent aussi sur les côtés, et les touches ← → du clavier font le même
travail. Ce n'est pas le classeur qui bouge mais **une feuille** : elle part
presque de chant, pivote sur la reliure et retombe à plat, avec l'ombre qu'elle
jette en tombant, pendant que la page d'en face se découvre. L'animation se
désactive si le système demande moins de mouvement. Un bouton **Plein écran**
donne tout l'écran au classeur.

**Pochettes vides : opaque ou transparent** — deux façons de lire un trou.

- **Opaque** — la carte manquante apparaît en noir, à sa place.
- **Transparent** — on voit au travers, comme dans un vrai classeur.

  Une pochette a **deux faces** : la page 1 et la page 2 sont les deux côtés
  d'une même feuille, et deux cartes y tiennent dos à dos. En 3 × 3, la
  pochette 1 de la page 1 *est* la pochette 3 de la page 2 — mêmes rangées,
  colonnes inversées, puisqu'on la regarde par l'autre côté.

  Le regard part donc du bon côté : depuis une page **impaire** on va vers les
  pages suivantes, depuis une page **paire** vers les précédentes. À chaque
  feuille traversée, les colonnes s'inversent une fois sur deux, et la face
  alterne : une feuille, c'est le **dos** de la carte d'en face ; deux
  feuilles, son **recto** ; trois, un dos à nouveau. On s'arrête à la première
  pochette garnie ; si on sort du classeur sans rien trouver, la pochette
  **reste noire**.

  Exemple, page 1 pochette 1 : la carte 1 vous manque mais la carte 12 est
  posée de l'autre côté de la feuille — vous voyez **le dos de la carte 12**.
  Si la carte 12 manquait aussi, vous verriez **la carte 19** de la page 3, de
  face et plus floue, parce que ce n'est plus la même feuille.

  La profondeur se lit trois fois : l'image s'efface, se trouble, et des points
  en haut à droite comptent les feuilles traversées. Le dos est dessiné (aucun
  visuel venu d'ailleurs) ; pour utiliser le vôtre, déposez
  `public/images/<série>/dos.webp`.

- **Repères de place** — en transparent, une option assombrit les pochettes
  vides et numérote leur place dans la page : la structure du classeur reste
  lisible même quand on voit à travers.

**Pages complètes et carte des pages** — une case à cocher marque chaque page
dont toutes les pochettes sont garnies. Au-dessus du classeur, le décompte des
pages **complètes**, **incomplètes** et **vides**, et une case par page avec sa
jauge de remplissage : un clic y mène.

**Sur téléphone et tablette** — toujours une seule page. Le classeur ouvert ne
garde qu'une ligne au-dessus de lui (la page, *Réglages*, le plein écran) ;
réglages, carte des pages et saut à la prochaine manquante s'ouvrent dans une
feuille, sans cacher la page.

**Doublons** — un module à part entière : toutes vos cartes détenues en
plusieurs exemplaires, filtrables **par série** et **par nombre de
duplication** (au moins 2 fois, 3 fois, 4 fois…, cumulatif), triables par
exemplaires, valeur, série, numéro, nom ou date. Avec le total d'exemplaires
concernés et la valeur de la sélection.

**Voir une carte en vraies couleurs** — ailleurs, une carte manquante est
volontairement désaturée pour repérer les trous d'un coup d'œil. Dans la fiche
d'une carte, jamais : l'illustration s'affiche telle quelle, possédée ou non,
et le bouton **Visuel plein écran** l'ouvre en grand avec quatre niveaux de
zoom (clic sur la carte, ou touches `+` et `−`, `Échap` pour fermer).

**Cartes non déclarées** — une carte qu'aucun import ne connaît se déclare à la
main : créez une **série personnelle** (depuis *Mes séries*), puis ajoutez-y la
carte avec son nom, son numéro, sa valeur, sa rareté et un visuel. La fenêtre
d'ajout le propose aussi directement quand une référence reste introuvable.

**Fonctionnalités** — la page `/fonctionnalites` liste tout ce que
l'application sait faire, besoin par besoin. Si une fonctionnalité n'y figure
pas, elle n'existe pas encore.

**Cartes d'une série** — filtres *toutes / possédées / manquantes / doublons /
favorites / étiquetées*, tri par numéro, date d'obtention, valeur, nom,
exemplaires ou rareté, recherche sur le nom, le numéro ou l'illustrateur, plus
des filtres avancés (liste de favoris, étiquette, rareté, plage de prix). Les
cartes absentes de la collection s'affichent en silhouette grisée avec la
mention **« Non possédée »**.

Chaque vignette porte son état : une **pastille verte** (possédée), **dorée**
(en double) ou **grise barrée** (non possédée) en haut à gauche, le **nombre
d'exemplaires** en haut à droite, et pour les doublons le calcul de la valeur
cumulée (`9 × 0,50 € = 4,50 €`). Une barre d'action donne accès au détail et
permet d'ajouter ou de retirer un exemplaire sans quitter la grille.

**Vérifier une carte** — le bouton *Vérifier*, dans une série comme dans la vue
globale, ouvre une fenêtre où l'on saisit une référence (dans une série, le
numéro seul suffit) et qui répond aussitôt **« Carte possédée »** ou **« Carte
non possédée »**, avec le nombre d'exemplaires, la valeur unitaire et cumulée,
la date de dernière obtention, les étiquettes et le visuel. On enchaîne les
vérifications sans fermer la fenêtre, on revient d'un clic sur une carte déjà
vérifiée, et on peut ajouter un exemplaire ou ouvrir la fiche complète.

**Affichage** — le nombre de cartes par page se choisit (24, 48, 96, 150 ou
300) et la densité bascule entre *confortable* et *compact* ; le choix de
densité est mémorisé.

**Ma collection** — la même mécanique, toutes séries confondues, pour parcourir
ce que vous possédez hors du contexte d'une série.

**Ajout de cartes** — une fenêtre qui ne se ferme pas entre deux saisies :

- on tape une référence (`51/103`, `DLR-51`, `51` avec une série en contexte, ou
  un nom de carte) et on valide avec Entrée ;
- la carte rejoint la liste du lot **en tête**, marquée « Dernière », avec son
  visuel, son numéro et ce que vous possédez déjà (« Déjà en collection ×2 »
  ou « Nouvelle carte ») ;
- une référence déjà saisie incrémente sa ligne, qui remonte elle aussi en
  tête ;
- la liste est défilante, limitée par le **booster** de la série (50 cartes
  sans réglage, 10 pour Règne Delta ; une carte répétée compte ou non selon la
  série) — au-delà, le champ de saisie laisse place à une invitation à
  valider ; un lot peut mêler des séries, chacune garde sa limite ;
- sur téléphone, la fenêtre prend tout l'écran : le champ reste collé en haut
  au-dessus du clavier, la série et la date tiennent sur une ligne repliée, la
  liste suit juste dessous, et les boutons + / − sont à la taille du pouce.

Après validation, le lot passe en **révision** : on corrige une quantité, on
remplace une carte par une autre référence, on retire une ligne. Le lot reste
consultable et modifiable plus tard depuis **Historique des ajouts**, et peut
être annulé en entier — les exemplaires correspondants sont alors repris.

**Exemplaires** — une carte possédée en plusieurs exemplaires garde une date
d'obtention par exemplaire, modifiable ou supprimable individuellement depuis la
fiche de la carte.

**Favoris et étiquettes** — autant de listes de favoris que souhaité (nom,
icône, couleur) ; une carte peut appartenir à plusieurs listes. Les étiquettes
sont libres. Les deux servent de filtres, dans une série comme dans la vue
globale.

### Les tableaux de bord

Le tableau de bord se décline en trois périmètres, avec le même contenu et le
même vocabulaire : **toute la collection**, **une série** (onglet *Tableau de
bord* sur sa page), **une liste de favoris**. Un sélecteur en haut de l'écran
passe de l'un à l'autre.

Chacun montre :

- le total de cartes différentes, d'exemplaires, de cartes en un seul
  exemplaire, de cartes en double, et de **cartes manquantes** ;
- les **exemplaires en trop** — ceux au-delà du premier : une carte détenue
  3 fois en donne 2, et ce sont ceux dont on peut se séparer ;
- les **pièces maîtresses** : la plus chère, la plus répétée, la plus rare
  (la rareté la moins représentée au catalogue, pas la plus chère), la dernière
  arrivée, et la plus chère qui vous manque encore ;
- la répartition **par nombre d'exemplaires** et **par rareté** ;
- les **acquisitions dans le temps** ;
- vos **listes de favoris** et vos **étiquettes**, chiffrées.

Les graphiques sont en SVG écrit à la main — aucune librairie, aucun lien
externe. Une seule teinte par graphique, parce que toutes ces mesures sont des
grandeurs et pas des identités, et chaque barre porte sa valeur écrite pour que
rien ne se lise à la couleur seule.

### L'inventaire

L'onglet **Inventaire** ne sert pas à afficher des chiffres de plus : il sert à
vérifier que l'application dit bien ce que contiennent vos classeurs et vos
boîtes.

Deux mesures le structurent. Une série faite `R` fois range, pour chaque carte,
`min(quantité, R)` exemplaires : ce sont les cartes **en classeur**. Tout le
reste — `max(0, quantité − R)` — ce sont les **supplémentaires**, les doubles
qui dorment à côté, ceux qu'on échange ou qu'on vend. Les deux s'additionnent
toujours au nombre d'exemplaires détenus.

- **Synthèse** — exemplaires, cartes différentes, en classeur, supplémentaires,
  remplissage des classeurs, valeur, et ce qui est sorti de la collection.
- **Par série** — une ligne par série : possédée ou non, connue (importée) ou
  personnelle, suivie ou non, avec catalogue, cartes différentes, exemplaires,
  classeur, supplémentaires, manquantes et valeur.
- **Cartes** — la même collection vue par portée : tout, en classeur,
  supplémentaires, en un seul exemplaire, en double ou plus ; filtrable par
  série, par liste de favoris, par étiquette.
- **Pointage** — le cœur du module (voir ci-dessous).
- **Anomalies** — cartes perdues, écarts non tranchés, quantités incohérentes
  avec les exemplaires datés, valeurs désynchronisées, cartes sans prix, séries
  que vos doubles permettraient de refaire.

### Le pointage

On choisit une portée — le classeur, les supplémentaires, ou tout — et une
série. L'application fige alors ce qu'elle croit détenir, carte par carte. Vous
comptez vos vraies cartes et saisissez ce que vous avez en main ; un bouton
confirme d'un coup toutes les lignes restantes comme conformes.

À la clôture, deux voies :

- **aligner la collection** sur ce qui a été compté. Les exemplaires manquants
  sortent comme **pertes** — tracées dans les mouvements, et annulables ;
- **laisser les écarts ouverts**, pour chercher la carte avant de trancher. Ils
  remontent alors dans les anomalies.

Un pointage peut aussi être abandonné : rien n'est modifié.

### Échanger, donner, vendre

Depuis la fiche d'une carte, **Céder cette carte** ouvre quatre opérations :

| Opération | Ce qu'elle fait |
|---|---|
| **Échange** | une carte part, une autre arrive — les deux d'un coup |
| **Don** | la carte quitte la collection sans contrepartie |
| **Vente** | avec un prix facultatif, **10 centimes par défaut** |
| **Perte** | carte égarée, abîmée, introuvable |

Les champs *avec qui*, *où* et *commentaire* sont facultatifs ; la date et
l'heure sont enregistrées seules. Un récapitulatif complet s'affiche avant
écriture — rien n'est enregistré avant. Chaque mouvement reste **annulable**
depuis la page *Échanges* : la collection revient exactement à son état d'avant.

Les exemplaires cédés sont les **plus récents** : le premier exemplaire obtenu
garnit le classeur, on se sépare des doubles.

### La valeur d'une carte

Le prix relevé à la source n'est pas la valeur affichée. Partout dans
l'application, la valeur retenue est :

```
pc = p + (6 × p) / 10        soit le prix source + 60 %
```

Le prix source reste conservé (`basePriceEur`) et s'affiche sur la fiche d'une
carte, sous la valeur retenue. Toutes les valorisations — carte, série, niveau,
lot, doublons, inventaire — utilisent la valeur retenue. L'export d'une série
rend le **prix source**, pour qu'un aller-retour n'applique jamais la
majoration deux fois.

---

## Apparence et modèles d'affichage

Tout ce qui se voit — couleurs, polices, rayons, ombres, animations — et la
disposition selon l'appareil sont regroupés dans un **modèle d'affichage**,
séparé des écrans, dans `client/src/templates/` :

- **Studio** (par défaut) — sobre et très contrasté : ardoise nocturne, or
  réservé à l'action et à la sélection, données en bleu ;
- **Atelier** — papier chaud, sarcelle, angles nets, mouvements discrets.

Le choix se fait dans **Apparence** (icône palette, en bas de la barre
latérale, du rail, ou dans la feuille « Plus » du téléphone), avec le thème
sombre ou clair. Selon l'écran, la navigation devient une **barre latérale**
(ordinateur), un **rail** d'icônes (tablette) ou des **onglets** (téléphone),
et les fenêtres sont centrées, en feuille ou en plein écran.

Pour créer votre propre design, dupliquez un modèle : la marche à suivre est
dans `client/src/templates/README.md`, et
`node client/src/templates/check-contrast.mjs <modèle>` vérifie les contrastes.

## Application mobile

L'espace collectionneur existe aussi en **application mobile**, sans
administration, dans **sept thèmes** au choix — électrique, plante, mer,
sable, feu, craft, arcade —, changés à tout moment dans ses **Réglages**.

- **Dans un navigateur** : <http://127.0.0.1:4000/mobile/>, servie par le
  serveur Kibôtos, avec la même connexion que l'application web.
- **Sur Android** : un APK construit par Capacitor.

```bash
npm run mobile:install                                     # une fois
JAVA_HOME=/opt/android-studio/jbr npm run mobile:android   # APK de débogage
```

Au premier lancement, l'application demande l'adresse du serveur
(`http://10.0.2.2:4000` depuis l'émulateur ; depuis un téléphone, l'adresse
de l'ordinateur, serveur lancé avec `HOST=0.0.0.0`). Tout est expliqué dans
[mobile/README.md](mobile/README.md).

Sur l'écran **Ajouter**, un **lecteur de cartes** transforme le champ de
saisie en viseur : la référence imprimée en bas de la carte (`DLR FR 007/103`)
est lue, l'illustration la confirme, la carte entre dans le lot, puis on passe
à la suivante, jusqu'au booster de la série. Chaque carte porte pour cela un **identifiant** comme
`DLR-fr-007/103`. Le moteur, Tesseract.js, est servi par Kibôtos (`node
mobile/app/tools/vendor.mjs` le copie depuis npm). Objectif, architecture et
mesures : [mobile/LECTEUR.md](mobile/LECTEUR.md).

L'**étagère** se replie (un classeur par série, ×N) ou se déplie (un classeur
par fois) dans les Réglages, où se règlent aussi les couvertures de la série
affichée — couleur ou matière, titre, informations ; la mise en page reste
celle de chaque thème. Ouvrir le classeur 2 montre la série au niveau 2.

Les thèmes viennent des **sept maquettes** de `mobile/designs/`, qui restent
consultables côte à côte :

```bash
npm --prefix mobile run designs   # puis http://127.0.0.1:4200/
```

## Sauvegarder et recharger ma collection

Les séries s'importent et s'exportent déjà (JSON + visuels). **Ce que vous
possédez** se sauvegarde séparément, dans son propre fichier.

### Depuis l'application

*Importer / sauvegarder* → onglet **Mes cartes possédées** :

- **Saisie rapide** — une référence par ligne, la quantité en option. Aucune
  limite de 10 ici : c'est fait pour charger toute une collection d'un coup.

  ```
  1 x5          ← 5 exemplaires de la carte 001
  005 x8
  7 x3
  011/103 x9    ← référence complète, la série est explicite
  20
  DLR-24
  ```

  Une **série par défaut** se choisit pour les références sans numéro de série.
  Deux comportements : *ajouter aux exemplaires existants* (par défaut) ou
  *fixer la quantité exacte*. Les références introuvables sont listées sans
  bloquer le reste, et l'ensemble forme **un lot annulable** depuis
  l'historique.

- **Télécharger ma collection** — un JSON qui contient vos exemplaires avec
  leurs dates, vos étiquettes, vos listes de favoris et les séries suivies.
- **Recharger depuis un fichier** — au choix, fusionner avec l'existant ou
  remplacer la collection.

### Sauvegardes automatiques

À chaque démarrage, l'application écrit une copie de chaque collection dans
`backups/collection-<compte>-<date>.json` (au plus une toutes les 6 heures, les
40 dernières conservées par compte). Une autre base que la vraie — la base de
test — range les siennes dans `backups/<base>/`. Ce dossier reste local et
n'est pas versionné.

```bash
npm run backup                                   # sauvegarde immédiate
npm run backups                                  # liste les sauvegardes
npm run restore -- backups/collection-….json --user ameur   # recharge (fusionne)
npm run restore -- backups/collection-….json --user ameur --replace   # repart de cette sauvegarde
npm run backup:full                              # toute la base, types Mongo compris
```

### Format exigé

Un fichier de cartes possédées **doit se déclarer** : sans la ligne
`"format": "pokedex-collection/1"`, il est refusé. C'est ce qui empêche un
export de série — même extension, structure différente — d'écraser votre
collection par erreur.

Le contrôle a lieu **avant toute écriture** : un fichier non conforme est
rejeté en entier, avec le détail de chaque problème (`cards[3] (051/103) :
« quantity » doit être un entier`), et la collection reste intacte. Le modèle
se télécharge depuis l'application, bouton **Modèle de fichier**.

| Clé | Obligatoire | Règle |
| --- | --- | --- |
| `format` | oui | `pokedex-collection/1` |
| `cards` | oui | tableau, 50 000 entrées au plus |
| `cards[].ref` | oui¹ | `001/103`, `51/103`, `DLR-51` |
| `cards[].number` + `setNumber` | ¹ | acceptés à la place de `ref` |
| `cards[].quantity` | non | entier de 1 à 999 ; absent vaut 1 |
| `cards[].acquiredAt` | non | tableau de dates (`2026-12-13` ou ISO) ; une par exemplaire |
| `cards[].tags` | non | tableau de textes |
| `cards[].favorites` | non | noms de listes ; celles qui manquent sont créées |
| `cards[].note` | non | texte libre |
| `favorites`, `series` | non | tableaux ; `series[].tracked` rétablit le suivi |

¹ `ref`, ou le couple `number` + `setNumber`.

Deux tolérances, signalées par un avertissement sans bloquer l'import : une
référence citée plusieurs fois voit ses quantités additionnées, et les dates
en trop par rapport à la quantité sont ignorées. Les références introuvables
dans les séries importées sont listées à la fin, le reste est chargé.

```jsonc
{
  "format": "pokedex-collection/1",
  "favorites": [{ "name": "Pépites", "emoji": "✨", "color": "#f5b301" }],
  "series":    [{ "setNumber": "103", "name": "Règne Delta", "tracked": true }],
  "cards": [
    {
      "ref": "001/103",            // référence lisible, pas un identifiant de base
      "quantity": 5,
      "acquiredAt": ["2026-12-13T10:00:00.000Z", "…"],  // une date par exemplaire
      "tags": ["échange"],
      "favorites": ["Pépites"]
    }
  ]
}
```

Un fichier réduit à
`{ "format": "pokedex-collection/1", "cards": [{ "ref": "001/103" }] }` est
accepté : hors `format` et `cards`, tout est facultatif.

---

## Importer une série

Trois chemins, le même format :

- **au catalogue partagé**, par le back-office (*Séries* → *Importer un
  JSON*) : la série arrive en brouillon, puis passe en validation ;
- **pour soi seul**, depuis l'application (*Importer / sauvegarder* → *Ma
  propre série*) : elle reste privée ;
- en déposant un fichier dans `data/` puis en lançant `npm run seed` : il est
  publié directement au catalogue.

Le format est volontairement simple : deux clés, `series` et `cards`.

```jsonc
{
  "formatVersion": 1,
  "series": {
    "setNumber": "103",            // requis — identifiant court, repris dans « 51/103 »
    "code": "DLR",
    "name": "Règne Delta",         // requis
    "language": "FR",              // FR par défaut
    "printedTotal": 103,
    "releaseDate": "2026-01-31",
    "priceSource": "Cardmarket",
    "pricesUpdatedAt": "2026-12-12T21:27:40.823Z",
    "source": "https://www.pokecardex.com",
    "logo": { "base64": "data:image/png;base64,…" }   // facultatif
  },
  "cards": [
    {
      "index": 1,                  // déduit de « number » si absent
      "number": "001/103",
      "name": "Scarhino",          // requis
      "rarity": "Commune",
      "illustrator": "Satoshi Ito",
      "priceEur": 0.03,
      "currency": "EUR",
      "versions": ["Standard", "Reverse"],

      // Visuel : une seule de ces clés suffit
      "image": "images/103/001.webp",        // fichier déjà présent sur le disque
      "imageFile": "001.webp",               // nom du fichier dans le ZIP
      "imageBase64": "data:image/webp;base64,…",  // visuel embarqué
      "remoteImage": "https://…",            // secours si rien en local

      "sourceUrl": "https://www.pokecardex.com/carte/26642",
      "sourceId": 26642
    }
  ]
}
```

Les alias français sont acceptés : `nom`, `numero`, `rarete`, `valeur`,
`illustrateur`, `cartes`, `serie`.

**Les visuels** arrivent de trois manières, au choix :

- un **ZIP** déposé à côté du JSON : chaque fichier est associé par
  `imageFile`, ou à défaut par son numéro (`001.webp`, `1.jpg`, `001-103.png`) ;
- en **base64** dans le JSON (`imageBase64`) — pratique pour un fichier unique
  et autonome ;
- déjà présents dans `public/images/<setNumber>/`, référencés par `image`.

Ils sont écrits dans `public/images/<setNumber>/` et servis par l'application.

**Réimporter** la même série (même `setNumber` et même langue) met à jour les
prix et les visuels sans toucher à votre collection ; le mode *Remplacer*
réécrit en plus la liste des cartes.

**Exporter** une série (bouton sur sa page, ou
`/api/series/:id/export?images=base64`) produit un JSON au même format : c'est
le gabarit le plus sûr pour en fabriquer une nouvelle.

---

## La série fournie — Règne Delta (103)

`data/serie-103.json` contient les **141 cartes** de la série, relevées sur
[PokéCardex](https://www.pokecardex.com) (fiches 26642 à 26782) : numéro
(`001/103` → `141/103`), nom, rareté, illustrateur, versions et **prix moyen
Cardmarket en euros**. Les 141 visuels sont dans `public/images/103/`.

Pour rafraîchir les prix :

```bash
npm run scrape -- --from 26642 --to 26782 --set 103
npm run seed          # réimporte, met à jour prix et instantanés
```

Le script ne lit que les données publiques de chaque fiche, avec une pause de
350 ms entre deux requêtes ; les visuels déjà téléchargés ne sont pas repris.

---

## Organisation du projet

```
server/src/
  index.js          point d'entrée : configuration, sauvegarde, écoute
  app.js            l'application Express : sécurité, API (/api et /api/v1), front
  auth/             mots de passe, sessions, rôles, middlewares
  workflow.js       circuit de validation ; audit.js : le journal
  db.js             connexion MongoDB et index
  lib.js            utilitaires partagés, compteurs par série
  query.js          construction des filtres et des tris
  import.js         import d'une série (JSON, ZIP, base64)
  media-links.js    liens signés vers les visuels privés (application mobile)
  identifiers.js    identifiant de carte DLR-fr-007/103 (lecteur de cartes)
  cache.js          cache court des agrégats du tableau de bord
  routes/           auth · categories · series · cards · collection · favorites ·
                    stats · board · inventory · movements · binders · media
  routes/service/   ce que le back-office appelle ; service.js : son canal, à part
  economy/          diamants, VIP, scans, boutique
server/test/        tests d'API
client/
  index.html        l'application des collectionneurs
  vitrine.html      la vitrine
client/src/
  pages/            connexion, compte, tableau de bord, séries, collection…
  components/       fenêtre d'ajout, grille, fiche carte, filtres, briques d'interface
  hooks.js, api.js  accès à l'API et état des requêtes (URL + React Query)
scripts/
  launch.mjs        lanceur unique (npm start)
  setup-admin.mjs   premier compte, rattachement des données
  backup.mjs        sauvegardes et restauration
  seed.mjs          import des JSON de data/
  scrape.mjs        récupération depuis PokéCardex
  version.mjs       la version, écrite partout (npm run version:set)
  deploy.mjs        la mise en ligne de origin/main (npm run deploy)
deploy/             le serveur en ligne : PM2, Nginx, guide (README.md)
docs/               documentation technique, pour développeurs et IA (docs/README.md : par où commencer)
mobile/
  app/              l'application mobile : www/ (noyau, lecteur de cartes, sept thèmes), android/ (Capacitor)
  LECTEUR.md        le lecteur de cartes par caméra : objectif, architecture, mesures
  designs/          les sept maquettes d'origine
data/               séries au format d'import
public/images/      visuels du catalogue
storage/            visuels des séries privées (non versionné)
```

### Modèle de données

**Toute donnée d'un collectionneur porte `userId`, et chacun de ses index
commence par `userId`** : une requête ne lit que les lignes de celui qui la
fait, qu'il y ait un compte ou cent mille — et `userId` est la clé de
partitionnement toute trouvée le jour où la base devra être répartie.

| Collection | Rôle |
| --- | --- |
| `users` · `sessions` | les comptes ; les sessions (empreinte du jeton seulement, expiration automatique) |
| `categories` | les jeux de cartes : Pokémon, One Piece… |
| `series` | une série : sa catégorie, son statut (brouillon, en validation, publiée, refusée), son propriétaire si elle est privée, les signatures de ceux qui l'ont créée, modifiée, publiée |
| `userSeries` | ce que chaque compte fait d'une série : suivie ou non, surnom, nombre de fois, noms des niveaux, classeur, couleur, et ses compteurs (exemplaires, cartes différentes, uniques, en double, manquantes, valeur, niveaux) |
| `cards` | le catalogue : une ligne par carte de chaque série |
| `items` | les collections : une ligne par (compte, carte possédée), avec ses exemplaires, étiquettes et favoris |
| `reviews` · `auditLogs` | les envois en validation ; le journal du catalogue |
| `wallets` · `walletOps` · `scanDays` · `economyDays` | diamants, VIP, scans et classeurs obtenus ; le grand livre ; les totaux du jour |
| `favorites` | les listes de favoris |
| `batches` | les lots d'ajout, pour relire et corriger après coup |
| `movements` | échanges, dons, ventes et pertes — avec un instantané des cartes, pour rester lisibles même si une carte disparaît du catalogue |
| `inventories` | les pointages : ce que l'application croyait détenir, ce qui a été compté, ce qui a été décidé |

Deux choix structurent les performances :

- chaque ligne de `items` **embarque un instantané de la carte** (nom, numéro,
  prix, visuel, série) : la vue globale filtre et trie sur des champs indexés,
  sans jointure ;
- chaque (compte, série) **porte ses propres compteurs** dans `userSeries`,
  recalculés à chaque écriture : la liste des séries et le tableau de bord ne
  parcourent jamais les cartes.

Les **niveaux** ne sont stockés nulle part : ils se déduisent de l'histogramme
des quantités, calculé en même temps que les compteurs. C'est ce qui permet
d'ajouter la notion de « faire une série plusieurs fois » sans toucher une
seule ligne de collection — et une invariante que les tests vérifient :

```
somme des cartes garnies de tous les niveaux = exemplaires au total
```

De la même façon, l'inventaire ne stocke pas « en classeur » et
« supplémentaires » : les deux se déduisent des niveaux déjà calculés, puisque
`Σ levels[n].owned` pour `n ≤ R` vaut exactement `Σ min(quantité, R)`. D'où une
seconde invariante vérifiée par les tests :

```
exemplaires au total = rangés en classeur + supplémentaires
```

La **valeur retenue** (`priceEur`) est stockée en base, le prix source
(`basePriceEur`) à côté : aucune requête n'a de multiplication à faire, et la
majoration ne peut pas s'appliquer deux fois.

### Tenue en charge

> Ces mesures datent d'**avant les comptes** (un seul collectionneur). Les
> index ont été refaits avec `userId` en tête ; les temps n'ont pas encore été
> remesurés dans ce modèle, avec plusieurs comptes.

Mesuré sur un jeu synthétique de **5 000 séries, 750 000 cartes et 390 000
cartes possédées** (médiane sur 5 appels) :

| Requête | Temps |
| --- | --- |
| Liste des séries (toutes pages, tous tris) | 9 – 17 ms |
| Cartes d'une série (tous filtres et tris) | 22 – 29 ms |
| Collection globale, tri par date / valeur / nom | 4 – 8 ms |
| Collection globale, page 500 | 59 ms |
| Filtre doublons · étiquette · plage de prix | 5 – 10 ms |
| Recherche par nom | 10 ms |
| Tableau de bord, favoris, étiquettes | 1 – 13 ms |
| Ajout d'un lot de 3 cartes | 33 ms |

Toutes les listes sont paginées, et la pagination reste stable : chaque tri
s'appuie sur un index composé terminé par `_id`.
