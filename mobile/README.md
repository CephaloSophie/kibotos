# Kibôtos · mobile

Deux choses vivent ici :

- **`app/`** — l'**application mobile** de Kibôtos : l'espace collectionneur,
  en sept thèmes au choix, branché sur le serveur. Elle s'ouvre dans un
  navigateur et se compile en application Android par **Capacitor**.
- **`designs/`** — les **sept maquettes** d'origine, d'où viennent les thèmes
  de l'application. Elles restent telles quelles, sur un instantané des
  données, pour comparer les directions.

## L'application

### Ce qu'elle contient

L'espace collectionneur, **sans administration** : tableau de bord, étagère
des séries, classeur, cartes et filtres (doublons, favoris…), fiche d'une
carte — d'où l'on échange, donne, vend ou déclare perdue —, ajout par lots,
historique des ajouts et des sorties, annulables. Les **Réglages** (dans le
menu de chaque thème) changent le thème, les sons et vibrations, la série
affichée, les séries suivies, les classeurs, la collection, ouvrent
l'historique, et déconnectent.
Inventaire, import et sauvegardes restent dans la version complète, sur
ordinateur ; les Réglages le disent, **sans lien** vers elle. Depuis la 2.2.0,
le menu de chaque thème ne porte plus que ses écrans, le catalogue et les
Réglages : ce qui est un filtre ou une action sur une carte n'y est plus.

**Aucune administration, d'aucune façon** — même pour un super
administrateur. L'application n'a ni écran ni lien qui y mène, et le serveur
la refuse au mobile : `/api/v1` ne monte pas `/admin`, et une session ouverte
par le téléphone reçoit 404 sur `/api/admin`. L'administration se fait sur
ordinateur, à `/admin`.

Les écrans portent sur **la série affichée** ; on en change depuis l'étagère
ou les Réglages. L'accueil dit le classeur affiché et en change d'un toucher ;
une étoile en fait celui sur lequel l'application s'ouvre.

**Mon classeur** : l'icône palette de l'en-tête du classeur, dans chaque
thème, le règle comme celui qui est posé à côté de vous : couverture (couleur
exacte comprise), pochettes par page (jusqu'à 6 × 6), feuilles, couleur des
pages, anneaux ou couture, sens du rangement, une ou deux faces, reverses à
côté de leur carte ou à la fin, pochettes laissées vides, cartes déplacées à la
main, et l'endroit où il est rangé. Pochettes vides opaques ou
**transparentes** : on voit alors au travers le dos ou la carte des pages
suivantes, comme sur le web.

**Le grand classeur** : couchez le téléphone, le classeur s'ouvre sur **deux
pages** ; redressez-le, une seule. L'icône en haut à droite passe à l'autre
affichage, même quand la rotation du téléphone est verrouillée ; les Réglages
fixent l'un des deux pour de bon. La feuille suit le doigt, deux doigts
agrandissent, une carte touchée se prend en main et dit combien il y en a.

**Tous les classeurs** : au-delà de six, un bouton des bibliothèques les montre
tous en petit, groupés par emplacement ; un appui long en choisit plusieurs, à
ranger ou à mettre au même format d'un coup.

**Le carnet d'échange**, dans le menu de chaque thème : ce que vous cherchez, ce
que vous pouvez échanger, tous classeurs réunis, avec la page et la pochette de
chaque carte. **Vérifier une carte** : un second scan qui dit si vous l'avez, en
combien d'exemplaires et où, **sans rien ajouter**. Les deux marchent sans
réseau, avec ce que le téléphone a gardé ; tout s'efface à la déconnexion.

**Mes séries et Mes classeurs.** Une série faite deux fois, ce sont deux
classeurs : deux écrans, dans chaque thème. **Mes séries** (`#/series`)
montre un classeur par série, marqué ×2 ; **Mes classeurs** (`#/classeurs`,
l'entrée « Mes classeurs » du menu) un par fois, chacun à sa couverture, avec
« 2 classeurs sur 3 » quand le serveur donne la limite du compte ; ceux
d'une même série se distinguent par « Classeur 1 sur 2 », « 2 sur 2 ». Ouvrir le
classeur 2 montre la série au niveau 2 — les cartes détenues au moins deux
fois —, sous un bandeau « Classeur 2 · titre » dont la croix ramène au
premier. La couverture de **n'importe quel** classeur se règle — couleur ou
matière (24 au choix), titre libre, informations affichées — depuis « Mes
classeurs » ou les Réglages, quelle que soit la série affichée. La mise en
page, elle, reste celle de chaque thème.

**Sons et vibrations.** Chaque thème a sa voix — décharge électrique,
bruissement de papier, bulle, sable, crépitement et enclume, tampon, bips
8 bits —, synthétisée par le téléphone (WebAudio) : aucun fichier de son.
Elle joue quand une page du classeur tourne, qu'une carte entre au lot,
qu'un lot est validé, qu'un booster est plein ; le changement d'écran est
proposé, éteint par défaut. Les Réglages donnent le volume (0 % = silence),
les moments, et la vibration (`navigator.vibrate`, permission `VIBRATE`).

**Retour d'une carte.** La fiche ramène à la page d'où on l'a ouverte (la
page du classeur, même après « carte suivante ») : le noyau lit l'historique
du navigateur, qui reste juste au-delà des 50 entrées où `history.length`
s'arrête.

**Booster.** L'écran Ajouter s'arrête au booster de la série — 50 cartes sans
réglage, 10 pour Règne Delta, réglé dans l'administration —, au clavier, aux
boutons + et à la caméra ; une carte répétée compte ou non selon la série.

### Le lecteur de cartes (caméra)

Sur l'écran **Ajouter**, le bouton caméra du champ de saisie le transforme en
**viseur** : on montre une carte, sa référence imprimée en bas (`DLR FR
007/103`) est lue, la carte entre dans le lot, et on passe à la suivante sans
quitter la caméra. Objectif, architecture, décisions et mesures :
**[`LECTEUR.md`](LECTEUR.md)**.

- **Deux cadrages**, choisis sous l'image (le dernier est retenu) :
  **Référence**, par défaut, une fenêtre large où l'on place la seule ligne de
  la référence, après avoir zoomé ; **Carte entière**, le cadre aux dimensions
  de la carte.
- **Zoom** : pincement à deux doigts ou paliers 1×, 2×, 3×… ; celui de la
  caméra si le navigateur l'ouvre à la page, sinon celui de l'image. La
  caméra arrière est demandée en 3 840 × 2 160 : le WebView d'Android n'ouvre
  pas son zoom, la netteté vient de la résolution.
- Carte entière : le texte **propose** (le numéro lu et ses voisins à un
  chiffre près), l'**image confirme** (l'illustration comparée aux visuels de
  la série) ; une carte n'entre que si les deux la désignent. Si seule l'image
  est sûre, le viseur **propose** la carte, et c'est l'utilisateur qui
  l'ajoute.
- Référence : l'illustration n'est plus dans l'image ; la carte lue est
  **toujours proposée**, avec son visuel, et un toucher l'ajoute.
- « Annuler » pendant 4 s, `+1` ; lot plein → « Valider et continuer » ; une
  carte d'une autre série est signalée (`GET /api/v1/cards/identify`), pas
  ajoutée.
- Moteur : **Tesseract.js**, servi par Kibôtos depuis `www/vendor/tesseract/`
  (10,8 Mo, chargé au premier usage ; l'APK passe à 11,9 Mo). Pour le mettre à jour :
  `npm --prefix mobile/app install` puis `node mobile/app/tools/vendor.mjs`.
- La caméra n'existe que dans une page **sécurisée** : l'APK, ou
  `http://127.0.0.1` sur l'ordinateur. Sur un téléphone en
  `http://192.168.x.x`, le bouton explique pourquoi et renvoie au clavier.

### Dans un navigateur

Rien à installer : le serveur Kibôtos sert l'application sur **`/mobile/`**.

```bash
npm start            # puis http://127.0.0.1:4000/mobile/
```

Même origine que l'application web : la session passe par le cookie
habituel. Sur un téléphone du même réseau, lancez le serveur avec
`HOST=0.0.0.0` et ouvrez `http://<ordinateur>:4000/mobile/`.

### Sur Android

```bash
npm run mobile:install                      # une fois : Capacitor
JAVA_HOME=/opt/android-studio/jbr npm run mobile:android
```

L'APK de débogage sort dans
`mobile/app/android/app/build/outputs/apk/debug/app-debug.apk`. Capacitor 9
demande **Java 21** (le JDK d'Android Studio convient) et le SDK Android 37 ;
le premier build télécharge Gradle et ses dépendances.

```bash
adb install -r mobile/app/android/app/build/outputs/apk/debug/app-debug.apk
npm --prefix mobile/app run open            # ou : ouvrir le projet dans Android Studio
```

L'application joint d'elle-même **le serveur écrit dans l'APK**, aujourd'hui
`https://kibotos.cephalosophie.com` (`deploy/README.md`) :

```bash
npm run mobile:serveur                                    # affiche l'adresse
npm run mobile:serveur -- https://kibotos.cephalosophie.com
npm run mobile:serveur -- --aucun                         # l'application la demandera
```

puis `npm run mobile:android`. « Changer de serveur », sur l'écran de
connexion, en choisit un autre, qui garde ensuite la priorité :

| Où tourne le serveur | Adresse | Serveur lancé avec |
|---|---|---|
| en ligne | `https://kibotos.cephalosophie.com` | `npm run deploy` |
| cet ordinateur, vu de l'émulateur | `http://10.0.2.2:4000` | rien de plus |
| cet ordinateur, vu d'un téléphone du même réseau | `http://192.168.x.x:4000` | `HOST=0.0.0.0` |

La version de l'application (`VERSION` de `kb.js`, `versionName` et
`versionCode` d'Android) suit celle de Kibôtos : `npm run version:set -- 2.2.0`
à la racine. Les Réglages affichent celle de l'application et celle du serveur.

Android 17 demande aussi l'autorisation de joindre les **appareils du réseau
local** (groupe « appareils à proximité ») : sans elle, aucun serveur de la
maison ne répond. L'application la demande au démarrage.

En natif, la session est un **jeton** (`Authorization: Bearer`), gardé sur le
téléphone ; le serveur admet l'origine de l'application par CORS
(`KIBOTOS_APP_ORIGINS`), sans cookie. Les visuels d'une série privée arrivent
par des **liens signés** (24 h), puisqu'une balise `<img>` n'envoie pas de
jeton.

iOS n'est pas généré : Xcode ne tourne pas sous Linux. `npx cap add ios`
sur un Mac suffirait à commencer.

### Comment elle est faite

```
app/
  src/                  les sources : noyau/, parties/, themes/<id>/
  www/                  ce qui est servi ; ses scripts sont assemblés depuis src/
    index.html          entrée : serveur (natif), connexion, collections, thème
    kb/kb.js            le noyau partagé : API, session, données, écritures,
                        Réglages, retour Android, barres du système
    kb/entree.js        les étapes de l'entrée
    kb/kb-systeme.css   la couche commune (feuilles, messages), dans un Shadow DOM
    kb/lecteur.js       le lecteur de cartes par caméra, chargé à la demande
    kb/accord.js, compte.js, boutique.js   l'accord avant ML Kit, la suppression
                        du compte, la boutique : à la demande aussi
    vendor/tesseract/   le moteur de lecture, copié par tools/vendor.mjs
    themes/<id>/        les sept maquettes, branchées sur le noyau ; systeme.css y habille
                        les écrans communs
  android/              projet Android généré par Capacitor (build ignoré par git)
  tools/icones.mjs      icône du lanceur et écran de démarrage, tirés de kb/icone.svg
  tools/vendor.mjs      copie Tesseract.js et ses données depuis node_modules
  tools/assembler.mjs   src/ → www/ (npm run mobile:assemble)
  capacitor.config.json
```

Chaque thème lit `window.KIBOTOS`, que le noyau remplit depuis le serveur
(`GET /api/v1/series/:id/deck`, une série d'un seul tenant), et écrit par
`window.KB` : `ajouterLot`, `ajouterExemplaire`, `favori`. Les étagères sont
`KIBOTOS.mesSeries` (un classeur par série) et `KIBOTOS.mesClasseurs` (un par
fois), couverture comprise ; `KB.habiller(id, n)` ouvre l'éditeur de
couverture d'un classeur ;
le lot se mesure par `KB.booster` (`accepte`, `charge`, `plein`, `refus`).
L'écran répond tout
de suite ; si le serveur refuse, un message le dit et la page se recharge
pour redire l'état réel.

**Modifier un thème** : ses modules dans `app/src/themes/<id>/`, puis
`npm run mobile:assemble` (`-- --suivre` recommence à chaque modification) ; son
`styles.css` dans `app/www/themes/<id>/`, avec `livre.css` (grand classeur, mur,
carnet) et `systeme.css` (Réglages, catalogue, historique… aux couleurs du thème). Les menus délèguent au noyau par un attribut
`data-kb` (`reglages`, `catalogue`, `serie:<id>`, `classeur:<id>:<n>`,
`couverture:<id>:<n>`, `couvertures`, `reglages-classeur`, `choisir-classeur`,
`livre`, `tous-les-classeurs`, `carnet`, `verifier`,
`ceder:<index>`, `historique`, `retour`, `camera`)
ou par `KB.aller(…)` quand le menu doit d'abord se refermer. Le lien de
retour d'une fiche de carte porte `data-kb="retour"` et le libellé de
`KB.retourFiche()` : le noyau ramène à la page d'où la carte a été ouverte
(la page du classeur, « Mes cartes »…), par l'historique, sans empiler
d'entrée. Les boutons carte précédente et suivante de la fiche portent
`data-kb-carte="precedente|suivante"` : le noyau les active aussi d'un
balayage du doigt. Les pochettes vides d'un classeur portent
`data-kb-poche="<numéro de pochette>"` (`KB.classeur.poche(p, i)`) : le noyau
y pose ce qu'on voit au travers.

**Brancher le lecteur dans un thème** : l'enveloppe du champ porte
`data-kb-champ`, le bouton `data-kb="camera"`, et l'écran d'ajout appelle
`KB.lecteur.brancher({ ajouter, retirer, valider, ligne })` — `ajouter(carte)` rend
`'plein'` si le lot ne peut plus prendre de ligne, `ligne(carte)` rend celle
du lot qui la porte. Chaque ligne affiche `KB.lot.puce(ligne)`, le bouton de
son tirage, et le lot validé passe `tirages: ligne.tirages`. Le viseur s'habille par les
variables `--lecteur-accent`, `--lecteur-fond`, `--lecteur-encre`,
`--lecteur-rayon`, `--lecteur-police`, `--lecteur-graisse` (facultative : une
police qui s'élargit à 800 déborde des boutons), `--lecteur-bouton`,
`--lecteur-bouton-encre` et `--lecteur-mot`, posées sur l'enveloppe.

**Après une modification de `src/`, d'une règle partagée ou des couvertures**
(les fichiers du serveur et du web qu'importent `app/src/parties/regles.js` et
`app/src/noyau/couvertures.js`) : `npm run mobile:assemble`, sinon
`npm run check` échoue. Pour Android, ensuite, `npm run mobile:android` (qui
fait `cap sync`).

### Limites connues

- Chaque nouvel écran est à écrire **sept fois**, une par thème
  (`OBJECTIF.md`, Q8).
- La **mise en page** d'une couverture (bandeau, tranche, centrée) n'est pas
  appliquée : chaque thème garde sa forme de classeur. Le contraste des
  couvertures est mesuré pour le web, pas sous les effets de chaque thème.
- Au classeur 2 et au-delà, les quantités sont celles du niveau : une carte
  détenue 4 fois s'y lit ×3.
- `androidScheme: http` et `cleartext` : l'application joint un serveur HTTP
  du réseau local. Un serveur en ligne passerait en HTTPS.
- L'identifiant `com.cephalosophie.kibotos` est à confirmer avant toute
  publication sur un magasin d'applications.

## Les maquettes

### Voir les maquettes

```bash
npm --prefix mobile run designs
```

Puis **http://127.0.0.1:4180/** : la galerie des sept designs, côte à côte,
avec un bouton « même écran partout » pour comparer, par exemple, les sept
classeurs. Chaque design s'ouvre aussi seul, en plein écran.

Le serveur (`serve.mjs`, sans dépendance) ne sert **que** `mobile/designs/` et
`public/images/` — jamais `.env`, les sauvegardes ni le code.

### Les sept designs

| Dossier | Thème | Direction |
|---|---|---|
| `designs/electrique/` | électrique | Haute tension |
| `designs/plante/` | plante | L'herbier |
| `designs/mer/` | eau / mer | Le grand large |
| `designs/sable/` | sable | Les dunes |
| `designs/feu/` | feu | La forge |
| `designs/craft/` | craft | L'atelier papier |
| `designs/arcade/` | arcade | La borne |

Chacun a sa fiche (`designs/<id>/README.md`) : concept, menu, classeur,
filtres, palette avec ses contrastes mesurés, typographie, icônes, mouvement.

### Les règles communes

Elles sont dans **`designs/BRIEF.md`** : mêmes écrans, mêmes adresses
(`#/accueil`, `#/classeur/N`…), même vocabulaire des compteurs que le
prototype, aucun lien externe, aucun emprunt à Pokémon, impeccable de 360 à
430 px de large.

### Vérifier un design

```bash
npm --prefix mobile install             # une fois
npm --prefix mobile run check -- mer     # zéro problème exigé
npm --prefix mobile run planche -- mer   # les dix écrans sur une image
```

Captures dans `mobile/.captures/<id>/` (non suivi par git). Le contrôle est
décrit dans `designs/BRIEF.md`, section 7.

### Données

`designs/_shared/data.js` est un **instantané en lecture seule** de la vraie
collection (série 103), plus quelques séries fictives (`demo: true`) pour
remplir l'étagère. Les maquettes n'écrivent jamais dans la base (l'application, elle, y écrit), et ne contiennent aucun
chiffre en dur : regénérer l'instantané suffit à les mettre à jour.

### Polices

Installées par npm (`mobile/package.json`, licence OFL), puis les fichiers
utiles sont **copiés** dans `designs/<id>/fonts/` : une maquette n'a pas besoin
de `node_modules` pour s'afficher. `npm --prefix mobile install` n'est utile
que pour changer de police.
