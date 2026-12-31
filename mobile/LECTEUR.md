# Lecteur de cartes par caméra — objectif et architecture

> **Statut : validé par l'architecte le 18 décembre 2026, construit le même
> jour.** Ses réponses aux questions sont en section 12 ; ce qui a changé en
> route, et les mesures du banc d'essai, en section 14. **Essayé une fois sur
> le téléphone de l'architecte** : la référence restait illisible. D'où le
> cadrage « Référence » et le zoom (2.0.7, section 15), mesurés au banc, puis
> sur le téléphone : image floue, 6 s par lecture. La suite est étudiée dans
> `docs/identification-des-cartes.md`.

## 1. L'objectif

Demandé par l'architecte :

1. Dans l'application mobile, sur l'écran **Ajouter**, le champ qui sert à
   saisir une carte propose la **caméra**.
2. Au premier usage, le téléphone **demande la permission** d'utiliser la
   caméra ; puis **le champ se transforme en vue de la caméra**.
3. La caméra **lit la référence imprimée en bas de la carte** : la série, la
   langue, le numéro de la carte dans la série.
4. Chaque carte reçoit un **identifiant** qui réunit ces trois informations —
   exemple donné : `DLR-fr-07/103` pour Apireine.
5. **Plusieurs cartes à la suite dans le même écran caméra** : dès qu'une
   carte entre dans la liste, on passe à la suivante.
6. Un design **joli et cohérent** avec chacun des sept thèmes.

## 2. Ce qu'il y a à lire

Le bas d'Apireine (`public/images/103/007.webp`), de gauche à droite :

```
 ┌───┐ ┌─────┬──┐
 │ J │ │ DLR │FR│  007/103  ●
 └───┘ └─────┴──┘
```

| Élément | Sur Apireine | Ce qu'on en fait |
|---|---|---|
| marque de règlement | `J` (blanc, encadré) | ignorée |
| code de la série | `DLR` — **blanc sur pavé sombre** | identifie la série |
| langue | `FR` — **très petit**, accolé au code | confirme la langue |
| numéro / total imprimé | `007/103` — **italique**, sombre sur la couleur du type | identifie la carte |
| symbole de rareté | `●` | ignoré |

Ce que cela implique pour la lecture :

- **Deux contrastes inversés sur la même ligne** : le code est clair sur
  fond sombre, le numéro sombre sur fond clair. Le prétraitement doit traiter
  les deux.
- **Le fond change avec le type** : vert pour Apireine, rouge, bleu, et
  probablement sombre pour d'autres types — à vérifier sur de vraies cartes.
- **Le numéro peut dépasser le total** : `141/103` pour les cartes secrètes ;
  c'est normal, pas une erreur de lecture.
- **Le `FR` est minuscule.** Il sera la lecture la moins sûre. Le code et le
  numéro suffisent à trouver la carte ; la langue est une confirmation.
- Les cartes plus anciennes n'ont pas forcément le code ni la langue imprimés
  (seulement un symbole de série et `51/102`). Prévu en secours (section 4),
  **non vérifié** faute de cartes sous la main.

## 3. Ce que la base contient déjà, ce qui manque

Vérifié dans la vraie base :

| Donnée | État |
|---|---|
| `series.code` = `DLR`, `series.language` = `FR` | **déjà là** (fichier d'import) |
| `cards.seriesCode`, `cards.language`, `cards.number` = `007/103` | **déjà là**, sur chaque carte |
| identifiant de carte `DLR-fr-007/103` | **manque** |
| index pour retrouver une carte par son identifiant | **manque** |
| route pour retrouver une carte hors de la série affichée | **manque** |

**Format proposé** : `<CODE>-<langue>-<numéro imprimé>`, soit
**`DLR-fr-007/103`**. Le numéro est écrit **comme sur la carte**, sur trois
chiffres : c'est ce que la caméra lit et ce que la base stocke déjà.
L'exemple donné, `DLR-fr-07/103`, a deux chiffres : voir la question Q1.

## 4. Le parcours

```
 Champ « Numéro ou nom »  [📷]
          │ toucher la caméra
          ▼
 Permission Android (une seule fois) ── refusée ──► message + retour au clavier
          │ accordée
          ▼
 ┌──────────── le champ s'agrandit en viseur ────────────┐
 │  Cherche   « Placez la carte dans le cadre »           │
 │     │ le texte propose, l'image confirme (2 sur 3)     │
 │     ▼                                                  │
 │  Reconnue  vignette + « Apireine · 007/103 »           │
 │     │ ajout dans le lot (la ligne remonte en tête)     │
 │     ▼                                                  │
 │  Ajoutée   vibration courte, « Annuler » 4 s           │
 │     │ la carte quitte le cadre, ou une autre apparaît  │
 │     └──────────────► Cherche (carte suivante)          │
 └─────────────────────────────────────────────────────────┘
```

- **Une carte à la fois, sans quitter la caméra.** Après un ajout, le lecteur
  **ignore la même carte** tant qu'elle reste dans le cadre : sinon il
  l'ajouterait cinq fois par seconde. Il repart dès que la carte sort du
  cadre ou qu'une autre apparaît.
- **Doublons voulus** (on scanne trois Onix à la suite) : retirer la carte et
  la remontrer suffit ; un bouton **« +1 »** sur la dernière ligne fait la
  même chose sans bouger.
- **Lot plein** (10 lignes, la règle actuelle) : la caméra se met en pause
  et propose **« Valider et continuer »** ; un nouveau lot s'ouvre, caméra
  toujours ouverte.
- **Carte d'une autre série que celle affichée** (Q6) : en phase 1, message
  « DLR-fr-007/103 n'est pas dans Règne Delta » ; en phase 2, ajoutée quand
  même, via le serveur.
- **Lecture impossible** (reflet, carte abîmée) : au bout de quelques
  secondes, un rappel — lampe, incliner la carte, ou taper le numéro. Le
  clavier reste **toujours** à un toucher. Si l'image seule désigne une carte
  sans hésiter, le viseur la **propose** (« C'est elle ? Ajouter ») : c'est
  l'utilisateur qui décide, jamais le lecteur.
- **Règle d'or : ne jamais ajouter une mauvaise carte.** Mieux vaut ne rien
  lire que lire faux. Toute lecture est confrontée au catalogue avant d'être
  acceptée (section 5).

## 5. L'architecture proposée

### Vue d'ensemble

```
 THÈME (×7, peu de code)          NOYAU kb (une seule fois)                     SERVEUR
 ─────────────────────            ─────────────────────────────                 ───────
 bouton 📷 dans le champ ──► KB.lecteur.ouvrir(champ, { ajouter })
                              │
                              ▼
                         <kb-lecteur>  composant web, Shadow DOM
                              │
               ┌──────────────┼──────────────────────────────┐
               ▼              ▼                              ▼
          1. Caméra      2. Échantillonneur            6. Habillage
          getUserMedia   4 à 6 images/s,               variables CSS du thème
          → <video>      bande du bas recadrée
                              │ ImageBitmap (transféré)
                              ▼
                     3. Worker de lecture   ◄── moteur interchangeable
                        prétraitement            (Tesseract.js d'abord)
                        + OCR, liste blanche
                              │ texte + confiance
                              ▼
                     4. Analyseur                 « DLR FR 007/103 »
                        motifs, corrections       → { code, langue, n°, total }
                              │
                              ▼
                     5. Juge : le texte propose, l'image confirme
                        candidats = n° lu + voisins à un chiffre près
                        illustration de la caméra ↔ visuels du deck
                        2 décisions sur 3 ─────────────── autre série ──► GET /api/v1/cards/identify
                              │ carte sûre
                              ▼
 ajouter(carte) ◄──────── rappel du thème : la ligne entre dans SON lot
```

### Pourquoi ces choix

1. **La caméra dans la page (`getUserMedia` + `<video>`), pas une caméra
   native.** C'est la seule façon que **le champ devienne le viseur**, à sa
   place, aux couleurs du thème. Les plugins de caméra native affichent leur
   aperçu *derrière* la page ou en plein écran : impossible à habiller par
   sept thèmes. Et c'est le même code dans le navigateur et dans l'APK.
2. **Un composant partagé dans le noyau, pas sept lecteurs.** C'est la
   réponse à Q8 d'`OBJECTIF.md` pour cette fonction : le lecteur s'écrit
   **une fois** ; chaque thème n'ajoute qu'un bouton, quelques variables CSS
   et le branchement sur son lot. Le composant vit dans un **Shadow DOM**
   (comme les Réglages) : le thème ne peut pas le casser, et il ne déborde pas
   sur le thème. Les variables CSS, elles, traversent le Shadow DOM : c'est
   par elles que le thème l'habille.
3. **Lecture hors du fil principal (Web Worker).** L'OCR prend des centaines
   de millisecondes ; dans le fil principal, le viseur saccaderait. Le worker
   reçoit une image, rend du texte ; s'il est occupé, l'image suivante est
   simplement sautée.
4. **On ne lit qu'une bande, pas la carte entière.** Le cadre guide place le
   bas de la carte à un endroit connu ; on n'envoie au moteur que la bande
   où se trouve la référence. Moins de pixels = plus rapide, et moins de
   texte parasite (attaques, description).
5. **Le texte propose, l'image confirme.** *(Changé en route, voir
   section 14.)* Le moteur lit `OO7/1O3`, `T25/103` pour `025/103`, ou
   alterne `016` et `019` sur la même image : le catalogue seul ne suffit
   pas, `125/103` existe. L'analyseur tire donc du texte des **candidats** —
   le numéro lu et ses voisins à un chiffre près (`0`↔`9`/`6`/`8`,
   `1`↔`7`…) qui existent dans la série — et c'est l'**illustration** vue par
   la caméra, comparée aux visuels du deck, qui choisit. Une carte n'entre
   que si le texte **et** l'image la désignent, deux fois sur les trois
   dernières images.
6. **Le deck déjà chargé.** L'application a en mémoire toutes les cartes de
   la série affichée (`/series/:id/deck`) : la plupart des lectures se
   résolvent **sans réseau, instantanément**. Le serveur n'est appelé que
   pour une carte d'une autre série.
7. **Un moteur interchangeable.** Le worker parle à un moteur par une
   interface unique : `lire(image) → [{ texte, confiance }]`. Changer de
   moteur (section 6) ne touche ni au viseur, ni à l'analyseur, ni aux thèmes.
8. **Le thème garde la main sur son lot.** Le lecteur appelle `ajouter(carte)`,
   la même fonction que le clavier : la ligne entre dans le lot du thème,
   avec son animation et sa règle « la dernière remonte en tête ».

## 6. Le moteur de lecture

| | **Tesseract.js** (WebAssembly) | **ML Kit v2** (Google, natif) | **PaddleOCR** (ONNX Runtime Web) |
|---|---|---|---|
| Où il tourne | navigateur **et** APK | **APK seulement** | navigateur et APK |
| Réseau | **aucun** : fichiers servis par Kibôtos | images gardées sur le téléphone, mais **mesures d'usage envoyées à Google** | aucun |
| Poids | **≈ 6 Mo** mesurés (moteur 2,9 Mo + langue 3,0 Mo) ; livrés : 10,8 Mo (deux variantes du moteur, langue décompressée — section 14) | quelques Mo dans l'APK | nettement plus lourd et plus complexe à intégrer |
| Photo réelle (flou, reflet, italique, texte inversé) | **moyenne** : dépend du recadrage et du prétraitement | **très bonne** : fait pour ça | bonne |
| Vitesse sur une bande | à mesurer (ordre de 100 à 500 ms) | rapide (dizaines de ms) | à mesurer |
| Licence | Apache 2.0 | conditions de Google | Apache 2.0 / MIT |
| Règle 4, aucun lien externe | respectée | **à trancher** (mesures vers Google) | respectée |

`TextDetector`, l'API de lecture de texte des navigateurs, est encore
expérimentale : on ne peut pas compter dessus.

**Recommandation : Tesseract.js d'abord, ML Kit en plan B.** Avec une seule
bande à lire, une liste blanche de caractères (`A–Z 0–9 /`) et le catalogue
pour juge, Tesseract devrait suffire — **mais cela reste à mesurer sur un vrai
téléphone**. S'il ne suffit pas, ML Kit se branche derrière la même interface,
dans un petit plugin Java local, pour l'APK seulement. Il demande alors votre
accord, à cause des mesures envoyées à Google (Q2).

## 7. Données et serveur

- **Identifiant** : nouveau champ `cards.identifier` (`DLR-fr-007/103`),
  calculé par `cardIdentifier` (`server/src/modules/cards/domain/cardIdentifier.js`),
  et par `syncSeriesIdentifiers` pour toute une série, en une seule requête :
  - après **chaque écriture du catalogue** — import, administration (code,
    langue, carte ajoutée, modifiée, supprimée), série privée, publication —
    parce que `refreshSeriesCatalog` le recalcule en premier ;
  - au **démarrage du serveur**, après la sauvegarde automatique, pour les
    cartes qui n'en ont pas encore (`migrateIdentifiers`) : la seconde fois,
    il n'y a plus rien à faire.
- **Index** `{ identifier: 1, ownerId: 1 }`, **non unique** : deux
  collectionneurs peuvent importer chacun leur série privée au même code, et
  un import en double ne doit pas échouer sur l'index. La route choisit la
  carte du compte d'abord.
- **Validation du format** (code, liste fermée de langues) : **non faite**.
  L'identifiant se calcule à partir de ce que l'import fournit ; une langue
  absente donne `null`, pas un identifiant faux.
- **Deck** : chaque carte y gagne son `identifier` ; la série, son
  `printedTotal`.
- **Route** `GET /api/v1/cards/identify?id=DLR-fr-007%2F103` : la carte,
  sa série, ce que le compte en possède — avec les règles de visibilité
  habituelles (publiée ou à soi, sinon **404**).
- **Tests** dans `server/test/` : calcul, migration, unicité, route,
  isolement entre comptes.

Rien ne touche aux collections des collectionneurs (`items`, `batches`…) : le
lecteur ajoute par les lots existants, annulables comme aujourd'hui.

## 8. Android et navigateur

**Dans l'APK**
- `AndroidManifest.xml` : permission `CAMERA`, et
  `uses-feature android.hardware.camera` avec `required="false"`, pour ne pas
  exclure les appareils sans caméra.
- La boîte de dialogue est déjà gérée par Capacitor : quand la page demande
  la caméra, `BridgeWebChromeClient.onPermissionRequest` demande `CAMERA` à
  Android, pour les pages de l'application seulement (vérifié dans le code
  de Capacitor 9). Il faut seulement que la permission soit déclarée.
- Permission refusée : message clair, retour au clavier, chemin vers les
  réglages d'Android si elle a été refusée définitivement.
- **Bouton retour** : il ferme d'abord la caméra, avant tout le reste.
- **Lampe** (`torch`), mise au point continue, vibration (`navigator.vibrate`,
  permission `VIBRATE`) — sans plugin supplémentaire.
- La caméra s'arrête dès que l'écran d'ajout se ferme, que l'application passe
  en arrière-plan, ou après deux minutes sans lecture : la batterie compte.

**Dans le navigateur — une limite à connaître**
Les navigateurs ne donnent la caméra qu'à une page **sécurisée** : HTTPS, ou
`localhost` / `127.0.0.1`.

| Où | Caméra |
|---|---|
| APK (origine `http://localhost`) | **oui** |
| ordinateur, `http://127.0.0.1:4000/mobile/` (webcam) | **oui** |
| téléphone, `http://192.168.1.20:4000/mobile/` | **non** — `navigator.mediaDevices` n'existe pas |
| téléphone, en HTTPS (serveur en ligne, un jour) | oui |

Dans le dernier cas, le bouton caméra explique pourquoi et renvoie au
clavier. Recommandation : **la caméra passe par l'APK** (Q7).

## 9. Le design

Le champ **se déplie en viseur** — il garde son cadre, ses angles, sa couleur ;
l'image de la caméra en haut, un bandeau aux couleurs du thème dessous, et le
lot reste dans la page, sous le viseur.

```
 ┌──────────────────────────────────────┐
 │ [⌨ Clavier]  Règne Delta · DLR · FR 🔦│  ← barre du viseur, sur l'image
 │   ┌──────────────────────────────┐   │
 │   ⌜                              ⌝   │  ← coins du cadre, couleur d'accent
 │   │      (image de la caméra)    │   │     hors du cadre, l'image est voilée
 │   │                              │   │
 │   │ Référence ici                │   │
 │   │╔════════════╗                │   │
 │   ⌞║ DLR 007/103║                ⌟   │  ← bande où se lit la référence
 │   └╚════════════╝────────────────┘   │
 ├──────────────────────────────────────┤  ← rien ne recouvre l'image
 │  Apireine ajoutée. Retirez-la et     │  ← état, en toutes lettres
 │  montrez la carte suivante.          │
 │ [img] Apireine · 007/103 · dans le   │  ← dernière ajoutée : +1, annuler (4 s)
 │       filet               [+1] [↶]   │
 └──────────────────────────────────────┘
```

*(Première version : le bandeau était posé sur l'image, comme une légende ;
les captures ont montré qu'il cachait la bande de la référence — celle même
qu'on vise. Il est passé dessous.)*

- **Trois états lisibles sans texte** : cadre au repos (accent atténué),
  lecture en cours (une ligne qui balaie la bande), carte reconnue (le
  cadre s'allume, la vignette du catalogue « tombe » dans le lot).
- **Chaque thème l'habille avec ses moyens** : `--lecteur-accent`,
  `--lecteur-encre`, `--lecteur-fond`, `--lecteur-rayon`, `--lecteur-police`,
  `--lecteur-graisse`,
  `--lecteur-trait`, `--lecteur-bouton`, `--lecteur-bouton-encre`, son mot
  pour l'ajout (`--lecteur-mot` : « branchée », « récoltée », « dans le
  filet », « déposée », « au creuset », « dans la pochette », « dans le
  lot ») et son icône de caméra dessinée dans son style. La structure est la
  même partout ; l'âme change. *Les ornements propres à chaque thème (bouée,
  « 1UP », tampon) n'ont pas été faits.*
- **Contraste**, mesuré le 18 décembre dans les sept thèmes : le texte du
  bandeau (encre du thème sur son fond) entre 14:1 et 16,5:1 ; le petit texte
  de la dernière carte ≥ 8:1 ; le texte des boutons ≥ 5,75:1 (mer, le plus
  bas) ; la bordure de la suggestion à la couleur de l'encre, ≥ 14:1 (à la
  couleur du bouton, elle tombait à 2,4:1 dans mer). Sur l'image, tout texte
  est posé sur un voile noir à 62 % au moins.
- **Mouvement réduit** respecté : plus de balayage ni de vignette qui tombe ;
  le cadre change simplement de couleur.
- **Cibles tactiles** ≥ 44 px : fermer, lampe, `+1`, annuler.

Avant de coder les sept habillages, je propose une **maquette** du viseur
dans deux thèmes très différents (mer et arcade), à valider ensemble.

## 10. Les outils

| Outil | Rôle | Statut |
|---|---|---|
| `getUserMedia`, `<video>`, Canvas, `createImageBitmap`, Web Worker | caméra, recadrage, lecture en parallèle | API du navigateur, rien à installer |
| **Tesseract.js 7** + `tesseract.js-core` 7 + données `eng` (`best_int`) | moteur OCR | npm (Apache 2.0), **copiés dans `www/vendor/tesseract/`** par `node mobile/app/tools/vendor.mjs` : rien n'est chargé d'ailleurs. Les fichiers de Tesseract.js pointent par défaut vers un CDN : `lecteur.js` donne **toujours** les chemins locaux |
| Capacitor 9 (déjà en place) | permission caméra, APK | déjà installé |
| ML Kit Text Recognition v2 | plan B, APK seulement | **seulement si Q2 l'accepte** |
| Express + MongoDB (déjà en place) | identifiant, index, route `identify` | déjà installé |
| `node --test` | tests du serveur | déjà en place |
| Chrome sans écran, **fausse caméra** (`--use-fake-device-for-media-stream --use-file-for-fake-video-capture`) + **ffmpeg** (présent sur la machine) | banc d'essai : une vidéo fabriquée à partir des 141 visuels (inclinaison, flou, bruit, lumière) passe devant le lecteur, et on mesure | à écrire |
| Émulateur Android (déjà en place) | permission, viseur, retour, lampe | déjà installé ; sa caméra est virtuelle |

**Ce que le banc d'essai mesurera** : part des cartes lues, temps jusqu'à
la lecture, et surtout **nombre de mauvaises cartes ajoutées (objectif :
zéro)**.

**Ses limites** : les visuels du catalogue font 444 × 620 px (référence haute
d'environ 8 px), soit moins net qu'un téléphone de près, mais sans reflet,
sans holographie, sans carte courbée. **Seul un vrai téléphone, avec de vraies
cartes, dira si la lecture est bonne** — je ne peux pas faire cet essai.

## 11. Les étapes

| Phase | Contenu | Vérification |
|---|---|---|
| 1. Données | `identifier`, migration, index, route `identify`, deck | `npm test`, migration sur `pokedex_test` puis sur la vraie base après sauvegarde |
| 2. Maquette | le viseur dans mer et arcade, sans lecture | **sautée** : l'architecte a demandé de coder directement ; les captures sont à valider après coup |
| 3. Lecteur | composant `<kb-lecteur>`, worker, analyseur, stabilisateur | banc d'essai, captures |
| 4. Sept thèmes | bouton, variables, branchement sur le lot | les sept écrans, contrastes, aucune erreur |
| 5. APK | permission, lampe, retour, arrêt de la caméra | émulateur ; **essai réel par l'architecte** |
| 6. Plus tard | carte d'une autre série ; reconnaissance par l'image en secours | à décider après les essais réels |

## 12. Décisions de l'architecte (18 décembre 2026)

| Question | Décision |
|---|---|
| Q1. Format de l'identifiant | **Comme imprimé sur les cartes Pokémon** : `DLR-fr-007/103` ; et le même principe pour **toutes les séries** (code, langue, numéro imprimé) |
| Q2. Moteur de lecture | **Tesseract.js d'abord**, ML Kit seulement si les essais réels le demandent |
| Q3. Ajout | **Automatique** dès que la lecture est sûre, avec « Annuler » |
| Q4. La même carte plusieurs fois | **Les deux** : la retirer et la remontrer, ou `+1` |
| Q5. Lot plein (10 lignes) | **Pause**, puis « Valider et continuer » sans fermer la caméra |
| Q6. Carte d'une autre série | **Phase 1 : message**, phase 2 : ajout via le serveur |
| Q7. Navigateur en HTTP sur téléphone | **Accepté** : la caméra passe par l'APK (ou HTTPS) |
| Q8. Plusieurs cartes | **À la suite** : une seule carte traitée à l'écran, puis la suivante |

Le texte des questions, avec les arguments, est conservé ci-dessous.

## 13. Les questions posées

**Q1. Format de l'identifiant.** `DLR-fr-007/103` (numéro comme imprimé) ou
`DLR-fr-07/103` (votre exemple) ? *Recommandation : `007`* — c'est ce que la
carte porte et ce que la base stocke ; avec `07`, `DLR-fr-07/103` et une
future saisie `007` désigneraient la même carte sous deux formes.

**Q2. Moteur de lecture.** Tesseract.js d'abord, ML Kit seulement si les
essais réels le demandent — ML Kit envoie des mesures d'usage à Google ?
*Recommandation : oui, dans cet ordre.*

**Q3. Ajout automatique ou confirmé ?** Dès que la lecture est sûre, la carte
entre dans le lot, avec « Annuler » pendant 4 s ; ou bien un toucher pour
confirmer chaque carte. *Recommandation : automatique*, plus rapide pour une
pile de cartes, et le lot reste à valider de toute façon.

**Q4. La même carte plusieurs fois.** La retirer et la remontrer, et le
bouton `+1`. *Recommandation : les deux.*

**Q5. Lot plein (10 lignes).** Pause, puis « Valider et continuer » sans
fermer la caméra. *Recommandation : oui.*

**Q6. Carte d'une autre série que celle affichée.** Phase 1 : refus avec
message ; phase 2 : ajout via le serveur. *Recommandation : oui.*

**Q7. Navigateur sur téléphone en HTTP : pas de caméra.** La caméra passe
par l'APK (ou par HTTPS le jour où Kibôtos sera en ligne). *Recommandation :
l'accepter.*

**Q8. « Plusieurs cartes en un seul écran caméra ».** Je l'ai compris comme
**plusieurs cartes à la suite**, sans quitter la caméra. Si vous pensiez à
**plusieurs cartes posées ensemble dans la même image**, c'est une autre
architecture : il faut repérer chaque carte dans l'image, et chaque référence
devient deux à trois fois plus petite, donc bien moins lisible.
*Recommandation : à la suite.*

## 14. Ce qui a été construit, ce qui a changé, ce qui a été mesuré

### Construit (18 décembre 2026)

| Où | Quoi |
|---|---|
| `server/src/modules/cards/domain/cardIdentifier.js` | l'identifiant `DLR-fr-007/103`, recalculé par série, rattrapé au démarrage |
| `server/src/modules/cards/cards.routes.js` | `GET /api/v1/cards/identify` |
| `server/src/modules/series/services/getDeck.js` | le deck porte `identifier` et `printedTotal` |
| `server/src/app/app.js`, `server/src/core/http/securityHeaders.js` | CORS des visuels pour l'application ; `camera=(self)` et `'wasm-unsafe-eval'` sur `/mobile/` seulement |
| `server/test/` | identifiants, route, migration, isolement, en-têtes : **50 tests sur 50** |
| `mobile/app/www/kb/lecteur.js` | le lecteur, une seule fois pour les sept thèmes |
| `mobile/app/www/kb/kb.js` | `KB.lecteur`, `data-kb="camera"`, le retour d'Android ferme d'abord la caméra |
| `mobile/app/www/themes/*/` | bouton caméra dessiné dans chaque style, variables `--lecteur-*`, branchement sur le lot |
| `mobile/app/www/vendor/tesseract/` | le moteur, 10,8 Mo, copié par `tools/vendor.mjs` (relancé par `npm run mobile:install`) ; l'APK passe de 3 à 11,9 Mo |
| `AndroidManifest.xml` | `CAMERA`, caméra **non exigée** pour installer, `VIBRATE` |

### Ce qui a changé en route

1. **Le texte seul ne suffisait pas.** Premier banc, lecture seule avec le
   catalogue pour juge : sur 25 cartes, 16 ajouts dont **3 faux** — `016` lu
   pour `019` (le moteur alternait les deux sur la même image, selon qu'elle
   était inversée ou non, et le vote « 2 sur 3 » retenait l'erreur), `125`
   pour `025` (« T25 », une lettre devant le numéro). D'où la règle actuelle :
   **le texte propose, l'image confirme** (section 5).
2. **La suggestion** : quand la référence reste illisible mais que l'image
   désigne une carte sans hésiter (corrélation ≥ 0,7, avance ≥ 0,2 sur la
   suivante, pendant 1,5 s), le viseur la propose ; l'utilisateur l'ajoute
   d'un toucher. L'image seule n'ajoute jamais rien.
3. **Le bandeau sous l'image**, et non plus dessus (section 9).
4. **Deux hauteurs de bande** lues à tour de rôle, avec et sans inversion :
   la bande calée au millimètre coupait la ligne « Illus. » en deux et faisait
   perdre 4 cartes sur 25.
5. **Une veille séparée de la lecture** (toutes les 150 ms) pour voir partir
   la carte ajoutée : une lecture peut durer près d'une seconde, et la même
   carte remontrée après 0,8 s de table vide n'était pas reprise.
6. **Lot plein** : la carte qui attendait entre d'elle-même après « Valider et
   continuer », si elle est toujours devant l'objectif.
7. **Index non unique** et **pas de validation du format** de l'identifiant
   (section 7).
8. Pas de composant `<kb-lecteur>` déclaré, mais un hôte à Shadow DOM — même
   effet ; Tesseract.js a son propre worker ; le recadrage passe par un canvas.
9. **Les données de langue sont livrées décompressées.** Dans l'APK, le moteur
   restait bloqué en « Préparation » : le paquet Android décompresse tout
   fichier `.gz` et lui retire son extension, et `eng.traineddata.gz`
   répondait 404. `tools/vendor.mjs` décompresse donc le fichier, et le
   lecteur dit `gzip: false`, dans le navigateur comme dans l'APK (+2,3 Mo).

### Banc d'essai

**Méthode.** Les 141 visuels de Règne Delta posés sur une table en bois,
720 × 960, chacun avec une rotation (±2,5°), une échelle (0,95 à 1,02), un
décalage (±14 px), un flou (0 à 0,9 px), une lumière (0,82 à 1,12), un reflet
une fois sur quatre et du bruit ; chaque carte 2,4 s, puis 0,8 s de table
vide ; une carte montrée deux fois de suite. Chrome sans écran lit cette vidéo
comme une caméra ; l'application mobile (thème mer, 390 × 844) est sur
l'écran Ajouter, caméra ouverte, sur la base de test ; la validation du lot
n'écrit rien.

| Banc | Présentations | Ajouts automatiques justes | **Faux ajouts** | Suggestions (justes) | Ni l'un ni l'autre | Délai médian | Lecture médiane |
|---|---|---|---|---|---|---|---|
| texte seul, 25 cartes | 25 | 13 | **3** | — | 12 | — | — |
| texte + image, 25 cartes | 25 | 20 | **0** | 8 (8) | 0 | 1,1 s | 238 ms |
| texte + image, 141 cartes | 142 | 80 | **0** | 75 (75) | 3 | 0,97 s | 204 ms |

- **Aucune mauvaise carte ajoutée**, et aucune mauvaise carte suggérée.
- 139 présentations sur 142 aboutissent, automatiquement ou par suggestion.
- Les cartes **secrètes** (104 à 141) sont les plus dures : 27 sur 38 ne sont
  pas lues automatiquement. Leur référence est **blanche, cernée de noir, sur
  un fond holographique**.
- Le viseur fonctionne dans **les sept thèmes** (même carte ajoutée, aucune
  erreur, fermeture propre).

**Ce que le banc ne dit pas.** Les visuels du catalogue font 444 × 620 : la
référence n'y a qu'une dizaine de pixels de haut, quand une caméra de
téléphone en donnerait deux à trois fois plus. Le banc est donc **plus dur
qu'un téléphone pour la lecture**, mais **plus facile pour l'image** : la
caméra y voit exactement le visuel du catalogue, sans perspective, sans reflet
holographique, sans carte courbée ni main. Les seuils (`SEUIL_*`,
`MARGE_*` dans `lecteur.js`) sont réglés sur ce banc ; **ils seront à revoir
avec de vraies cartes**.

### Vérifié sur l'émulateur Android (API 37)

- au premier toucher sur la caméra, **Android demande la permission**
  (« Allow Kibôtos to take pictures and record video? ») ;
- **refusée** : le viseur le dit et indique le chemin des réglages d'Android ;
  « Réessayer » repose la question ;
- **accordée** : l'image de la caméra s'affiche dans le champ, le moteur est
  prêt en une dizaine de secondes sur l'émulateur (logiciel, sans
  accélération), et le viseur cherche une carte. La caméra de l'émulateur est
  une scène virtuelle : **aucune carte n'y a été lue**.

### Pas vérifié

- un **vrai téléphone**, avec de **vraies cartes** : vitesse (le moteur met
  ≈ 200 ms par lecture sur cet ordinateur, un téléphone moyen sera plusieurs
  fois plus lent), reflets, holographie, mise au point ;
- les cartes **anciennes** sans code ni langue imprimés, et les **autres jeux**
  (numéros comme `OP01-001`) : prévus dans l'analyseur, jamais essayés ;
- une carte d'**une autre série** : la route est testée, pas le parcours
  dans le viseur.

## 15. Zoomer sur la référence (2.0.7, 19 décembre 2026)

### La demande

Premier essai de l'architecte, sur son téléphone, avec de vraies cartes : la
référence n'est pas lisible dans le viseur. Il veut **pouvoir zoomer sur la
référence**, sans que la caméra s'ouvre aux dimensions de la carte : avec
l'appareil photo du téléphone, zoomé sur le bas de la carte, il la lit sans
peine.

**Pourquoi le cadre « carte entière » ne suffit pas.** Sur une carte 30C, le
numéro (`001/128`) a 1,3 mm de haut, 1,5 % de la carte. La carte occupant
80 % de la hauteur du viseur, une image de 1 080 pixels de large ne lui donne
qu'une quinzaine de pixels : à la limite du moteur, et en dessous dès que la
mise au point flotte. S'approcher n'aide pas : sous 10 cm, l'objectif
principal ne fait plus le point.

### Ce qui a été fait

| | |
|---|---|
| **Zoom** | pincement à deux doigts sur l'image, ou paliers `1×` `2×` `3×` `5×` (ceux que la caméra permet). Si le navigateur ouvre le **zoom de la caméra** (`zoom` dans `getCapabilities()`, demandé par `zoom: true` à l'ouverture), c'est lui : la caméra recadre son capteur, ce qui donne de **vrais pixels en plus**. Sinon, l'image est agrandie à l'écran (jusqu'à 4×) : aucun pixel de plus, mais on vise mieux et la carte reste à une distance où l'objectif fait le point. Le zoom est retenu par cadrage (`kb.lecteur.zoom.<cadrage>`). |
| **Cadrage « Référence »** (par défaut) | plus de cadre aux dimensions de la carte : une **fenêtre large** (88 % × 3,4:1) au milieu de l'image, et un exemple de la série affichée au-dessus (« Ex. : 30C FR 001/128 »). Le moteur lit toute la fenêtre, à deux tailles d'image (160 et 240 px de haut), clair sur sombre et l'inverse. |
| **Cadrage « Carte entière »** | le viseur d'avant, zoom en plus. |
| **Choix** | sous l'image (« Référence » · « Carte entière »), retenu (`kb.lecteur.cadrage`). |
| **Lecture exacte** | `lectureExacte()` : le numéro et le total lus chiffre pour chiffre tels qu'ils sont imprimés (`007/103`, pas `07/103`). Elle comprend le symbole de rareté « ● » collé au total (`072/1280`), la barre lue comme un 7 (`1097128`), et une lettre collée devant le numéro quand elle ne peut désigner aucune autre carte (`D072` ; `T25` reste ambigu si `125` existe). |
| **Essais à distance** | `KBLecteur.diagnostic()` : résolution, zoom, réglages et capacités réels de la caméra ; `KBLecteur.apercu()` : la dernière image envoyée au moteur. Lisibles par le débogage du WebView (`chrome://inspect`) sur le téléphone branché. |

### En cadrage Référence, la carte est proposée, pas ajoutée

Sans l'illustration dans l'image, **rien ne confirme la lecture**. Le banc l'a
montré : rejouées hors navigateur, les 14 lectures de la carte 147 ont toutes
donné « 157 », dans les quatre façons de lire ; la 118 a donné « 115 » huit
fois, la 038 « 035 » sept fois. Une règle « 3 lectures exactes sur 6 » aurait
ajouté la mauvaise carte. Le cadrage Référence **propose donc toujours** la
carte lue, avec son visuel, son nom et son numéro ; un toucher sur
« Ajouter » la fait entrer dans le lot :

- lue exactement 2 fois (et aucune autre carte lue exactement) : proposée
  aussitôt, « Référence lue : touchez « Ajouter » si c'est la bonne carte » ;
- lue de façon incertaine (le numéro et ses voisins) : proposée après 1,5 s,
  « Lecture incertaine : comparez l'image avant d'ajouter » ;
- la carte ajoutée n'est plus proposée tant qu'elle reste dans la fenêtre ;
  une seconde sans rien de lisible, et elle peut être reprise (deux
  exemplaires de suite) ; `+1` reste là ;
- une carte d'une autre série est signalée, comme avant.

C'est la règle d'or appliquée au texte comme elle l'était à l'image (« l'image
seule ne fait que proposer »).

### Banc d'essai

Les visuels 30C (600 × 825) sont posés sur la table et agrandis comme les
verrait une caméra zoomée sur le bas gauche de la carte : la ligne de la
référence couvre 60 à 85 % de la fenêtre, avec rotation (±2°), décalage,
flou (0 à 0,8 px), lumière et reflet une fois sur quatre ; 41 présentations
(10 cartes secrètes, une carte montrée deux fois de suite), 3,2 s chacune,
1,2 s de table entre deux. Un utilisateur simulé touche « Ajouter » 0,6 s
après qu'on lui propose la carte qu'il montre, et seulement celle-là.

| Banc | Proposées justes, ajoutées | Sans proposition juste | Propositions fausses (écartées) | **Faux ajouts** | Délai médian |
|---|---|---|---|---|---|
| zoom de la caméra (l'image arrive agrandie) | 29 / 41 | 12 | 1 (157 pour 147) | **0** | 1,1 s |
| zoom de l'image ×2 (deux fois moins de pixels) | 28 / 41 | 13 | 4 (012 pour 017, 059 pour 049…) | **0** | 1,35 s |

- Les **cartes secrètes** restent les plus dures : leur numéro est blanc,
  cerné de noir, sur fond holographique. Sur les 10, 2 sont lues au premier
  banc, 4 au second.
- **Non-régression, cadrage Carte entière** : le banc de la section 14
  (Règne Delta, 142 présentations), même utilisateur simulé : 138 cartes
  ajoutées justes (72 seules, 66 proposées puis touchées), 80 propositions,
  toutes justes, **aucun faux ajout**.
- Avant les règles de lecture exacte (`● ` collé, barre lue 7, lettre
  collée), le même banc ne donnait que 17 cartes : la plupart des communes
  se lisaient `LED072/1280`.
- Le banc est **plus dur qu'un téléphone pour le texte** : les visuels sont
  agrandis 2 à 3 fois, le numéro y est flou ; une caméra zoomée le voit net.
  Il est **plus facile pour tout le reste** : ni perspective, ni main, ni
  reflet holographique réel.

### L'APK sur l'émulateur Android

L'APK 2.0.7, sur l'émulateur (Android 17, **WebView 159, celui du téléphone
de l'architecte**), interrogée par le débogage du WebView :

- **le WebView n'ouvre pas le zoom de la caméra** : `getCapabilities()` ne
  porte pas `zoom`, ni `pan`, ni `tilt`. Seul le zoom de l'image reste ;
- pire, demander `zoom: true` à l'ouverture fait **préférer la caméra
  avant** : `facingMode: 'environment'` n'étant qu'une préférence, le
  navigateur prend la caméra qui satisfait le plus de contraintes. Retiré ;
- d'où la **caméra arrière exigée** (`facingMode: { exact: 'environment' }`,
  repli sans exigence si l'appareil n'en a pas, un ordinateur par exemple) et
  demandée en **3 840 × 2 160** : c'est là que sont les pixels en plus. La
  caméra de l'émulateur plafonne à 1 280 × 960, rien n'est mesuré au-delà ;
- `ImageCapture` existe : une photo pleine résolution au moment de lire
  (`takePhoto()`) reste une piste si la vidéo plafonne trop bas ;
- le viseur s'ouvre, en cadrage Référence à 2× par défaut ; paliers, passage
  en Carte entière et retour fonctionnent.

### Pas vérifié

- **Le téléphone de l'architecte** (Samsung, Android 16, WebView 159) : la
  résolution que donne vraiment sa caméra arrière à la page, et donc ce que
  gagne la 4K. À mesurer avec `KBLecteur.diagnostic()`, téléphone branché et
  déverrouillé, viseur ouvert.
- La lecture sur de **vraies cartes**, zoomées : taux de lecture, cartes
  secrètes, reflets.

### Question ouverte

**Q9. Cadrage Référence : ajout au toucher, ou automatique ?** Q3 a décidé
l'ajout automatique dès que la lecture est sûre ; en cadrage Référence, elle
ne l'est jamais, faute d'image pour confirmer (147 lu « 157 », ci-dessus).
Pour l'automatiser sans enfreindre la règle d'or, il faudrait confirmer par
l'image ce que la caméra voit autour de la référence — le bas de la carte, sa
couleur, le nom de l'illustrateur —, comparé au même endroit du visuel de
chaque carte candidate. C'est faisable, mais les seuils ne se régleront que
sur de vraies cartes. *Recommandation : garder le toucher jusqu'aux essais
sur le téléphone, puis décider avec les mesures.*
**Sans objet depuis la 2.3.0** : le cadrage Référence a été retiré
(section 17).


## 16. Essai sur le vrai téléphone (20 décembre 2026)

Sujet repris par l'architecte dans la branche `kibotos-006` : corriger le
lecteur web, puis le mesurer sur son téléphone (Samsung SM-S731B, Android 16,
WebView 159) avec de vraies cartes de Règne Delta, avant de trancher Q10.
L'APK d'essai a été pilotée à distance par le débogage du WebView : chaque
lecture, sa durée, sa netteté et, toutes les 2 s, l'image du cadre en pleine
résolution. Validation du lot neutralisée : **rien n'a été écrit**.

### Ce qui rendait la référence floue : la mauvaise caméra

Pour `facingMode: 'environment'` en 3 840 × 2 160, le WebView ouvrait
« **camera 2, facing back** », une caméra arrière **sans mise au point**
(`focusMode: ['manual']` seulement). La référence y restait floue à toute
distance, lampe allumée ou non :

| Caméra | Lectures | Netteté médiane | Lectures exactes |
|---|---|---|---|
| camera 2 (sans mise au point) | 194 | 33 | **0** |
| camera 2, lampe allumée | 94 | 31 | **0** |
| **camera 0** (principale, `continuous`, dès 10 cm) | 107 | 67 | 5 cartes différentes |

Le lecteur cherche donc désormais une caméra arrière qui fait la mise au point
(`cameraQuiFaitLePoint`), la principale d'abord, et retient son choix
(`kb.lecteur.camera`). Ce n'était pas, comme supposé le 19 décembre, la carte
tenue trop près : à cette distance-là, la caméra principale est nette.

### Ce qui rendait la lecture lente : la veille

La veille recopie une part de l'image 4K pour voir si la carte a changé :
200 à 800 ms sur ce téléphone, quand elle revenait toutes les 150 ms. Elle
saturait le fil principal : **7 s par lecture** en Carte entière (les 6 s du
19 décembre). Elle se cale maintenant sur son propre coût (au plus un
cinquième du temps), et ne tourne plus en cadrage Référence, où elle ne
servait à rien : 1,1 s par lecture en Carte entière, 0,45 s en Référence,
plus 0,5 à 0,8 s pour recopier la bande de l'image 4K.

### Les autres corrections

- **Zoom conseillé** : calculé d'après la résolution de la caméra pour que la
  ligne de la référence remplisse la fenêtre à 16 pixels de caméra par
  millimètre (la carte vers 15 cm) ; c'est le palier marqué « conseillé ».
  La référence se lisait dès 14 px/mm. Les zooms retenus avant
  (`kb.lecteur.zoom.*`) sont ignorés.
- **Netteté mesurée** à chaque lecture (99ᵉ centile du gradient de la bande) ;
  trois lectures floues de suite sans rien de lu : « Image floue : éloignez
  un peu le téléphone de la carte, et tenez-le immobile. »
- **Carte entière : le texte propose aussi.** Le numéro lu exactement deux
  fois sans que l'image confirme (045 et 115, holographiques, lus 7 et 5 fois)
  n'aboutissait à rien. La carte est maintenant **proposée** ; un toucher
  l'ajoute. L'ajout seul reste réservé au texte confirmé par l'image (règle
  d'or).
- `KBLecteur.lire(image, zone, hauteurs)` relit une image fixe comme le
  viseur : les images de la séance se rejouent hors du téléphone.

### Mesures, caméra principale

| Cadrage | Durée | Cartes lues justes | Ajoutées | Fausses |
|---|---|---|---|---|
| Référence (zoom ×4 conseillé) | 2 min | 022, 045, 074, 089, 115 (5 proposées) | 4 touchées | **0** |
| Carte entière (×1 et ×3) | 2 min | 022, 045, 115 | 022 seule (texte + image) | **0** |

La **126/103** (secrète, holographique), montrée de loin au zoom ×1, n'a pas
été lue.

**Non-régression sur le banc** (sections 14 et 15, fausse caméra, mêmes
présentations) : Carte entière, 139 cartes ajoutées justes sur 142 (138 le
19 décembre), 82 propositions toutes justes, délai médian 1,4 s (1,9 s) ;
Référence, 29 sur 41 (29), une proposition fausse écartée (157 pour 147, comme
avant). **Aucun faux ajout.**

### La chaleur

Après 40 minutes de caméra 4K et de lecture continue, le téléphone était à
48 °C, en **alerte thermique 4 sur 6** (`dumpsys thermalservice`), sa
batterie baissait sur le câble, et les lectures retombaient à 8 s. Séance
arrêtée. Un usage réel dure quelques minutes, et le viseur se met en pause
sans carte ; mais la 4K recopiée depuis la page coûte cher, ce qu'un moteur
natif (CameraX + ML Kit, Q10) éviterait.

### Pas vérifié

- **10 à 15 cartes** n'ont pas été passées : l'essai s'est arrêté sur la
  chaleur. Taux de lecture sur une série entière, cartes secrètes : inconnus.
- La proposition par le texte en Carte entière n'a pas pu être vue sur le
  téléphone, déjà trop chaud ; sur le banc, elle ne propose rien de faux.
- Les autres téléphones : le choix de la caméra suit les noms que donne
  Android (« camera 0, facing back »).

## 17. Le viseur plein écran, la rafale et ML Kit (2.3.0, 20 décembre 2026)

### La demande

L'architecte, après la séance de la section 16 : rester plusieurs secondes
concentré sur la référence est trop pénible. Il demande :

- une **rafale** d'environ 6 images en une seconde, déclenchée **dès qu'une
  carte est dans le cadre**, même mal placée ; pendant l'analyse, un trait qui
  balaie l'écran, et l'utilisateur peut se reposer ;
- si la référence est illisible, l'application **recommence seule** ;
- **plus de cadrage Référence** : un seul cadre, celui de la carte ;
- la carte reconnue **ajoutée aussitôt**, avec une notification verte
  « +1 », ou « +2 » si elle est déjà prise dans la session ; une nouvelle
  notification remplace l'ancienne ;
- les consignes (« illisible », « éloignez le téléphone ») par des
  **couleurs et des gestes**, pas par des phrases : on ne lit pas en visant ;
- ne jamais avoir à défiler pour voir la dernière carte ajoutée ;
- la carte reconnue **affichée en grand**, belle dans chaque thème, avec
  **Confirmer** et **Annuler** ; dès la réponse, la carte reste ou sort du
  lot, et la capture suivante reprend ;
- des bibliothèques plus puissantes sont permises (un autre OCR), à condition
  que leur licence ne pose pas de problème ; un usage fluide, rapide et
  impressionnant.

### Les choix

- **Q10 tranchée : sur le téléphone**, dans l'APK. C'est le choix de Claude,
  sur la délégation de cette demande (« choisir un autre OCR ») ;
  l'architecte peut le renverser. La caméra est **CameraX**, native, sous la
  page rendue transparente : la mise au point, la lampe et la résolution sont
  celles d'Android, sans passer par la caméra du WebView (section 16). Le
  texte est lu par **ML Kit Text Recognition v2** (latin), **embarqué** dans
  l'APK. Il lit toute la carte, nom compris : 0,25 à 0,4 s par image sur le
  téléphone de l'essai, 0,66 s une fois chaud (mesures plus bas).
- **Q9 sans objet** : le cadrage Référence n'existe plus.
- **Le navigateur garde Tesseract.js** (repli) : le même viseur, la même
  confirmation, mais la lecture de la bande de la référence, à la suite, au
  lieu d'une rafale.
- **ML Kit, ce qu'il faut savoir** (pages de Google lues le 20 décembre 2026 :
  conditions de ML Kit, déclaration des données Android) :
  - gratuit ; les conditions de Google APIs s'appliquent, et l'on ne doit pas
    décompiler les modèles ;
  - **les images ne quittent pas le téléphone** : ML Kit « does not send that
    data and the resultant outputs to Google servers » ;
  - en revanche, il envoie à Google des **mesures d'usage** : modèle et
    système du téléphone, application et version, latence, erreurs,
    identifiant d'installation. Aucune option ne les coupe. Kibôtos doit le
    dire à ses utilisateurs et le déclarer dans la fiche *Data safety* de
    Google Play, le jour où l'APK y sera publiée.

  C'est ce que la recommandation de Q2 réservait au cas où les essais réels
  l'exigeraient : ils l'ont exigé (section 16).

  **Décision de l'architecte (20 décembre 2026)** : ces mesures sont
  déclarées à Google Play et aux utilisateurs. **Qui refuse n'a pas la
  lecture par la caméra** et garde la saisie au clavier. L'écran
  existe depuis la 2.8.0 (`www/kb/accord.js`) : posée avant la première
  ouverture du viseur, dans l'APK seulement (Tesseract n'envoie rien) ;
  « Refuser » et « Accepter » ont le même poids ; le choix se change dans les
  Réglages, « Lecteur de cartes ». `KB.lecteur.ouvrir()` est le seul passage :
  sans accord, ni le viseur ni ML Kit ne démarrent (`docs/juridique.md`,
  sujet 4).

### Comment ça marche

```
   page (HTML, le thème)                       Android (KbCameraPlugin.java)
   ─────────────────────                       ─────────────────────────────
   ouvrir({cadre})            ───────────────▶ CameraX : aperçu sous la page,
                                               analyse 16:9 jusqu'à la 4K
                              ◀─── veille ──── ≤ 5 fois/s, cadre ½ définition,
   ≥ 3 lignes de texte,                        ML Kit : lignes + netteté
   deux fois de suite
   rafale({n: 6, duree: 900}) ───────────────▶ mise au point sur le bas de la
                                               carte (≤ 0,6 s), puis 6 copies
                              ◀─── prise ───── du cadre en pleine définition
   « Analyse… » (on peut                       (≈ 1,5 s en tout)
   relâcher)                  ◀─── lecture ─── ML Kit, de la plus nette à la
   identifier() à chaque                       moins nette ; une par image
   image : sûre → stop()
                              ◀─── fin ─────── 
   carte → lot (+1) → grande
   fiche : Confirmer / Annuler
   puis veille : la carte doit
   partir, ou être remplacée
```

Le cadre est donné en fractions de la page ; le plugin le reporte dans
l'image du capteur, rotation et recadrage de l'aperçu compris (`zoneBrute`).
Une carte posée à côté du cadre n'est pas lue.

### La décision (`identifier`)

ML Kit rend chaque ligne avec sa place. Le **nom** se cherche dans les lignes
du **haut** de la carte, écrites en gros (« Évolution de Pichu », plus petit,
ne compte pas), à une lettre près (deux au-delà de 9 lettres). Le **numéro**
passe par l'analyse de toujours (`analyser`).

| Lu sur la rafale | Décision |
|---|---|
| le numéro exact **et** le nom de la même carte | sûre, la rafale s'arrête |
| le numéro exact deux fois, aucun nom lu | sûre |
| le code d'une autre de vos séries, deux fois | « Autre série », rien n'est ajouté |
| *en fin de rafale* : le nom, et un numéro à un chiffre près | cette carte |
| *en fin de rafale* : le numéro exact une seule fois, aucun nom | cette carte |
| *en fin de rafale* : un seul nom de la série, lu deux fois ou sans numéro | cette carte |
| un numéro que le nom contredit | **rien** (147 lu « 157 », section 15) |

Chaque carte retenue est **montrée en grand avant d'être gardée** :
l'utilisateur confirme toujours d'un toucher. La règle d'or (section 4)
change donc de forme : ce n'est plus l'image qui confirme le texte, c'est
l'utilisateur, la carte sous les yeux.

### Ce que dit l'écran

Une couleur, un geste, un ou deux mots. Les couleurs sont les mêmes dans les
sept thèmes, pour se lire d'un coup d'œil ; tout le reste (accent, fond,
police, rayons, bouton Valider) vient du thème (`--lecteur-*`).

| État | Cadre | Geste | Mots |
|---|---|---|---|
| rien dans le cadre | blanc | les coins respirent | Visez une carte |
| carte vue, mise au point | accent du thème | les coins se resserrent, la jauge se remplit | Ne bougez plus |
| images prises | accent | un trait balaie la carte | Analyse… |
| reconnue | **vert** | le cadre s'allume, vibration courte | Reconnue |
| floue | **orange** | les coins s'écartent | Plus loin |
| illisible | **orange** | le cadre fait « non », double vibration | Illisible, on réessaie |
| autre série | **bleu** | — | Autre série, et la bulle dit laquelle |
| carte prise, encore là | blanc | une petite carte sort par la droite | Carte suivante |

- **La bulle** (« +1 Démétéros », « +2 », « −1 … retirée ») : en haut,
  verte, une seule à la fois.
- **La grande fiche** : le visuel de la carte, son badge « +n », son nom, son
  numéro et sa rareté, **Annuler** et **Confirmer** (vert foncé, texte blanc).
  Le retour d'Android vaut Confirmer : rien n'est perdu par un geste réflexe.
- **Le plateau** en bas : les cartes prises depuis l'ouverture, la plus
  récente à gauche, avec ×n ; un toucher rouvre la carte pour en retirer une.
  À droite, le nombre de prises et **Valider**.
- **Lot plein** : la carte attend, en grand ; « Valider le lot » le valide
  puis l'y ajoute.
- Après une carte, la lecture attend qu'elle **parte** (deux veilles sans
  carte) ou qu'une **autre** la remplace (nom ou numéro différents lus en
  veille, ou moins de 30 % de mots communs) : la même carte n'est jamais
  ajoutée deux fois parce qu'elle est restée devant l'objectif.

### Mesuré sur l'ordinateur

Base de test, fausse caméra, validation du lot neutralisée.

| Essai | Résultat |
|---|---|
| Décision sur 12 cas simulés de ML Kit (nom et numéro, numéro mal lu, nom contraire, autre série…) | 12 sur 12 |
| Déroulé natif avec un faux plugin : veille, rafale, +1, Confirmer, carte qui part, +2, Annuler, carte remplacée sans sortir du cadre, illisible puis nouvel essai, floue, autre série, retour d'Android | tout juste, aucune erreur |
| Repli du navigateur, sept thèmes : ouvrir, reconnaître, Annuler ou Confirmer, attendre la suivante, fermer | 7 sur 7, reconnue en 1,0 à 1,6 s, aucune erreur |
| Repli du navigateur, 12 cartes à la suite, cadre à la nouvelle taille | 9 sur 12, **aucun faux ajout**, aucun doublon ; délai médian 1,5 s ; trois cartes sombres manquées (137, 099, 112) |

### Mesuré sur le téléphone (20 décembre 2026, 23 h 30)

L'architecte a passé ses cartes de Règne Delta sous l'APK 2.3.0, thème
Arcade, pendant une quinzaine de minutes (deux séances, une mise à jour entre
les deux). Validation du lot neutralisée : **rien n'a été écrit**.

| Mesure | Résultat |
|---|---|
| Cartes reconnues | **26 au moins**, toutes confirmées par l'architecte, aucune annulée |
| Cartes différentes | 022, 045, 074, 089, 115, et la **126/103, secrète holographique**, que Tesseract n'avait jamais lue (section 16) |
| Rafales sans décision | ≈ 6 sur ≈ 32, suivies d'un nouvel essai seul |
| Décision la plus fréquente | nom **et** numéro, dès la 1ʳᵉ ou la 2ᵉ image lue ; aussi numéro seul (deux fois), nom et numéro voisin, nom seul |
| Prise (mise au point + 6 images) | 1,1 à 1,7 s |
| Lecture ML Kit d'une image (cadre en pleine définition) | 0,25 à 0,4 s ; 0,66 s téléphone chaud |
| De la carte posée à la fiche affichée | ≈ 2 s |
| Température | 40,8 → 45,3 °C en ≈ 15 min, état thermique 2 sur 6 (Tesseract : 48 °C et état 4 en 40 min) |

Deux corrections après la première séance, réinstallées aussitôt :

- dans Arcade, la police en pixels écrivait « Confirmer » « OonArmer » (la
  ligature « fi » et le gras simulé) : le viseur coupe ligatures et gras
  simulé (`font-variant-ligatures`, `font-synthesis`) ;
- la veille mettait 0,3 à 0,4 s par image : elle ne lit plus qu'un pixel sur
  trois.

Le téléphone était posé au-dessus de plusieurs cartes étalées : le cadre en
prenait parfois le bas d'une voisine (deux numéros exacts lus) ; le nom a
départagé chaque fois.

### L'APK

- 47,5 Mo en débogage (59 Mo avant de limiter les architectures) : le moteur
  de ML Kit pèse 11 Mo par architecture, livrée pour `arm64-v8a`,
  `armeabi-v7a` et `x86_64` (`abiFilters`). Tesseract (11 Mo) reste dans
  `www/vendor/`, pour le navigateur.
- CameraX 1.7.0, ML Kit `text-recognition` 16.0.1 (`variables.gradle`).
- Le plugin est enregistré dans `MainActivity` (`registerPlugin`).

### Pas vérifié

- Sur le téléphone, **un seul thème** (Arcade) : la page transparente des six
  autres n'a été vue que sur l'ordinateur.
- Ni « Plus loin » (netteté sous 30) ni « Autre série » n'ont été vus sur le
  téléphone ; le seuil de netteté n'est pas réglé sur de vraies images.
- Une série entière, et un usage de plus de 15 minutes (chaleur).
- Que chaque carte confirmée était la bonne : l'architecte les a toutes
  confirmées, sans annulation ; le journal ne voit pas les cartes elles-mêmes.
- L'APK de publication (`minifyEnabled`) : seule l'APK de débogage a tourné.
- Le repli du navigateur lit mal les cartes sombres quand la carte n'occupe
  pas tout le cadre.
- Les autres téléphones : CameraX choisit lui-même la caméra arrière
  principale (`DEFAULT_BACK_CAMERA`) ; sur un téléphone sans mise au point
  automatique, rien n'a été essayé.

## 18. Le rideau : on peut relâcher (2.7.0, 30 décembre 2026)

### La demande

L'architecte : une fois les photos prises, seul le mot « Analyse… » change ;
la caméra reste à l'écran, et l'utilisateur croit que l'application scanne
encore. Il veut un écran d'analyse joli, aux couleurs du thème, **qui cache la
caméra ouverte**, avec une petite vibration et un son qui disent « c'est bon,
tu peux relâcher ».

### Ce qui se passe maintenant

| Moment | Écran | Main et oreille |
|---|---|---|
| la rafale finit (`prise`) | un **rideau opaque** tombe sur la caméra : une scène dessinée pour le thème, « C'est bon, relâchez », « Analyse de la carte… » | double vibration brève, déclic propre au thème |
| les images se lisent | la scène avance avec la lecture (`--lu`) | |
| trouvée | en 0,28 s le milieu se vide, la vraie carte arrive en grand **sur le décor** ; Confirmer ou Annuler | la vibration et le son de l'ajout |
| illisible, floue, autre série | en 0,42 s le décor dit non, la caméra revient avec sa consigne | double vibration |

- **La caméra ne se revoit qu'à la réponse** : la fiche s'affiche sur le décor,
  pas sur l'image de la caméra.
- **0,7 s au moins** : plus court, le rideau ferait un éclair. Si la carte est
  reconnue **avant** la fin de la rafale, il ne tombe pas : la carte s'affiche
  tout de suite, et cela suffit à dire qu'on peut relâcher.
- **9 s au plus** : si le moteur ne répond pas, le rideau se relève seul.
- La croix de fermeture reste au-dessus du rideau.
- Le déclic se coupe dans les Réglages (« Carte prise à la caméra »), et le
  lecteur respecte désormais le réglage des vibrations, qu'il ignorait.

### Standard ou Reverse (2.8.0)

Quand la carte existe en plusieurs tirages, la fiche en grand les montre sous
son nom : un toucher choisit, rien d'autre à faire. **Standard est choisi
d'avance** : la caméra ne sait pas reconnaître une reverse, et le dire à tort
fausserait un master set. Revoir une carte prise (plateau du bas) montre le
tirage de la dernière. Une carte qui n'a qu'un tirage ne change rien à l'écran.

### Dans un navigateur

Tesseract lisait la vidéo en continu : rien n'était jamais « pris ». Dès
qu'une première lecture donne une carte, le lecteur prend maintenant **trois
clichés** (0,3 s) avec la bande et le sens qui viennent de réussir, baisse le
rideau, et décide sur eux. S'ils ne suffisent pas : « Illisible », et la
lecture reprend.

### Le contrat d'un décor — `themes/<id>/analyse.js`

```js
window.KBAnalyse = { style: '…', html: '…', phase: function (racine, phase) {} };
```

Shadow DOM à lui, `:host` plein écran et opaque, `data-phase` (`analyse`,
`trouvee`, `rien`), `--lu` de 0 à 1, et deux emplacements vides,
`[data-mot="relachez"]` et `[data-mot="analyse"]`, que le lecteur remplit :
les mots sont les mêmes dans les sept thèmes. Pour regarder une scène sans
carte : `KBLecteur.rideau('analyse', 0.5)`, `'trouvee'`, `'rien'`, `null`.

### Les sept scènes

| Thème | Pendant l'analyse | Trouvée | Rien |
|---|---|---|---|
| Électrique | la carte est un circuit entre deux électrodes ; un arc la parcourt et l'allume | le circuit se vide dans un éclair | le courant retombe |
| Plante | une planche d'herbier ; une liane pousse autour du cadre, la feuille se colore | la planche se libère | la carte bascule |
| Mer | la carte coule sous la barque ; le sonar l'éclaire, la sonde descend | elle remonte vers la lumière | le sonar s'éteint, elle coule |
| Sable | un râteau trace ses sillons autour de la carte | elle laisse son empreinte | le sable la reprend |
| Feu | un coup de marteau sur l'enclume ; la plaque chauffe de bas en haut | la forge flamboie | la plaque refroidit et tombe |
| Craft | un tampon s'abat ; une loupe lit la broderie, un crayon coche | reste le trait de coupe | les coches s'effacent |
| Arcade | une machine à pince saisit la carte et la relit en pixels | la pince remonte | elle lâche la carte |

### Vérifié sur l'ordinateur

- Chemin de l'APK, avec un faux plugin, **dans les sept thèmes** : reconnue
  (prise → fiche en ≈ 1 s), reconnue avant la fin de la rafale (sans rideau),
  illisible, moteur muet, viseur fermé pendant l'analyse.
- Chemin du navigateur, avec une fausse caméra qui montre une vraie carte de
  Règne Delta : lue, prise, rideau, fiche, dans les sept thèmes.

### Pas vérifié

- **Rien sur un vrai téléphone** : ni la force de la vibration, ni le son, ni
  la fluidité des sept scènes pendant que ML Kit occupe le processeur.
- Le compteur de scans du jour (2.5.0) se règle sur la carte **confirmée** : il
  marche avec le rideau, vérifié sur l'ordinateur seulement.
- L'APK n'a pas été recompilée : `KbCameraPlugin.java` ne change pas, mais il
  faut un `npm run mobile:android` pour embarquer les nouvelles pages.
- Le tirage (Standard ou Reverse) d'une carte scannée n'est pas reconnu : la
  carte entre comme Standard, et se corrige sur sa fiche.

## 19. Vérifier une carte (2.9.0)

Demandé par l'architecte : à une table d'échange, savoir si l'on a la carte
qu'on tient, et combien, **par un scan différent de celui qui ajoute**.

### Ce qui change, et ce qui ne change pas

Le même viseur, la même rafale, le même rideau, le même moteur. Après la
lecture, tout diffère :

| | Ajouter | Vérifier |
|---|---|---|
| La carte lue | entre au lot (« +1 »), à confirmer | rien n'est écrit, rien à confirmer |
| Où l'on cherche | la série affichée | toutes les séries du compte, puis le catalogue |
| Scans du jour | un par carte | **aucun** |
| Réponse | la carte en grand | un panneau : ×n, où elle est, ce qui manque, ce qui est en trop |

Vert : je l'ai. Rose : elle me manque. Blanc : ni l'un ni l'autre. La vibration
le dit sans regarder : une fois, je l'ai ; deux fois, je la cherche. Les cartes
vérifiées restent en bas ; « Échanger » ouvre l'échange sur celle qui est
montrée.

### Trouver la carte parmi toutes les séries — `kb/verifier/reconnaitre.js`

1. Le code imprimé, le numéro sur son total et le nom désignent au plus douze
   séries du carnet ; `KBLecteur.identifier` décide dans chacune.
2. Plusieurs candidates d'égale force : elles sont montrées, et c'est l'œil qui
   choisit.
3. Aucune : `GET /cards/identify` (identifiant, ou numéro et lignes du haut).
   Une carte que le téléphone ne connaît pas n'est pas une carte qu'on n'a pas :
   sans réseau, l'écran le dit au lieu de répondre « non ».
4. Un numéro lu sans son nom : la réponse s'affiche avec « Numéro seul lu :
   comparez l'image ».

### Vérifié, et pas vérifié

- Sur l'ordinateur, dans les sept thèmes, avec un faux plugin caméra
  (`e2e/mobile-trade.test.mjs`) : une carte possédée cinq fois, une carte
  manquante, rien d'ajouté.
- **Rien sur un vrai téléphone** : ni une vraie carte, ni le temps de réponse,
  ni la lecture dans la lumière d'un salon.
