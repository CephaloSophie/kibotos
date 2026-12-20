# Reconnaître une carte à la caméra

> État au 19 décembre 2026. Les mesures portent sur la base locale (Règne Delta
> et 30ᵉ Anniversaire : 299 cartes avec visuel) et sur le téléphone de
> l'architecte (Samsung, Android 16). Seule la section 2 est codée (2.0.7).

## En bref

| | |
|---|---|
| **Le problème** | la référence (`025/128`) mesure 1,2 mm : trop petite pour la caméra de l'application |
| **Ce qui marche, mesuré** | reconnaître la carte à son **image** et à ses **mots** (nom, attaques…), comparés à une **fiche** préparée pour chaque carte : 97 % trouvées sans hésiter, 0 erreur |
| **Où lire le texte** | sur le téléphone (moteur natif, rapide, hors ligne) ou sur le serveur (une photo envoyée, ≈ 1 s) |
| **Recommandation** | section 7 |

---

## 1. L'OCR en une image

**OCR** = lire le texte d'une image. Le moteur ne comprend pas la carte : il
rend des lettres, avec des fautes. Il faut ensuite **comparer** ce texte à ce
qu'on sait des cartes.

```mermaid
flowchart LR
  A[Image de la carte] --> B[Moteur OCR] --> C["Texte lu, avec des fautes<br/>« Pikachu PV 7O Eclair »"] --> D[Comparaison<br/>avec la base] --> E[Carte trouvée]
```

Le moteur peut tourner à deux endroits :

```mermaid
flowchart LR
  subgraph TEL["Sur le téléphone"]
    C1[Caméra] --> O1[OCR] --> M1[Comparaison] --> R1[Carte]
  end
  subgraph SRV["Sur le serveur"]
    C2[Caméra du téléphone] -- "photo, via Internet" --> O2[OCR du serveur] --> M2[Comparaison] -- réponse --> R2[Carte]
  end
```

Règle à retenir : un moteur lit bien un caractère d'**au moins 16 pixels de
haut** (recommandation de Google pour ML Kit). Tout le problème de la section 2
vient de là.

---

## 2. Ce qui a été essayé : lire la référence

### 2.1 Où sont les indices sur une carte

```
┌────────────────────────────────┐
│ BASE  Pikachu            PV 70 │ ← nom ≈ 2,5 mm · PV ≈ 3 mm
│ ┌────────────────────────────┐ │
│ │                            │ │
│ │        illustration        │ │ ← départage les cartes de même nom
│ │                            │ │
│ └────────────────────────────┘ │
│  Éclair .................. 20  │ ← attaques : des mots propres à la carte
│                                │
│ Illus. Ken Sugimori            │ ← illustrateur
│ J 30C FR 025/128               │ ← référence ≈ 1,2 mm : la plus petite
└────────────────────────────────┘
```

Les versions 2.0.5 à 2.0.7 lisent la **référence**, la plus petite ligne de la
carte.

### 2.2 Pourquoi ça ne marche pas

| Constat | Mesure | Conséquence |
|---|---|---|
| La référence est minuscule | chiffres de 1,2 mm ; il en faut 16 px | il faut 13 px par mm : en 1080p, la carte à moins de 10 cm |
| De si près, l'objectif ne fait plus le point | sur le téléphone : la ligne est dans le cadre, mais floue | illisible, quel que soit le moteur |
| Le moteur est lent dans l'application | **6 s par lecture** sur le téléphone, 0,2 s sur l'ordinateur | 11 lectures en 2 minutes, aucune carte proposée |
| Une seule ligne, rien pour vérifier | au banc, la 147 lue « 157 » 14 fois sur 14 | un chiffre faux = une autre carte, sans alerte |

### 2.3 La piste du zoom

Dans l'appareil photo du téléphone, la référence se lit facilement. Ce n'est
pas le même zoom :

```mermaid
flowchart TB
  subgraph NATIF["Appareil photo du téléphone"]
    Z1[Zoom ×3] --> T1[Passe sur le téléobjectif] --> P1["Vrais pixels en plus<br/>carte à 20–30 cm, nette"]
  end
  subgraph APP["Kibôtos : une page dans un WebView"]
    Z2[Zoom ×3] --> T2["Le WebView ne donne pas<br/>le zoom de la caméra"] --> P2["Image agrandie à l'écran<br/>mêmes pixels, flou agrandi"]
  end
```

- **Mesuré** sur l'émulateur et sur le téléphone : `getCapabilities()` ne
  propose aucun `zoom`. Seul l'agrandissement à l'écran reste.
- La 2.0.7 demande la **4K** (2 160 px de large au lieu de 1 080) : deux fois
  plus de pixels, mais une image lourde à copier. C'est peut-être la cause des
  6 s, **pas prouvé**.
- Le vrai zoom n'existe qu'avec la caméra **native** (CameraX, section 5).

**Verdict** : on peut améliorer la lecture de la référence, mais elle restera
fragile : la plus petite ligne, une seule, et un résultat qui change avec
chaque téléphone.

---

## 3. Méthode A : l'empreinte de la carte

L'idée de l'architecte : lire ce qui est **grand**. Mesurée et élargie :
chaque carte reçoit une **fiche**, calculée une fois depuis son visuel du
catalogue, rangée dans une collection dédiée (`empreintes`).

### 3.1 Ce que vaut chaque indice

| Indice | Mesure sur la base | Verdict |
|---|---|---|
| Nom | lu juste 62 % ; mais **31 Pikachu** dans 30C : le nom ne désigne une seule carte que pour **49 %** d'entre elles | bon filtre, pas un identifiant |
| Nom + illustrateur + rareté | **96 %** des cartes uniques (données de la base) | presque suffisant… si on lit l'illustrateur, petit lui aussi |
| Mots de la carte (attaques, talents, PV) | « Méga-Sangsue », « Lueur Attrayante » : propres à une carte | fort, et **indépendant de la mise en page** |
| Illustration | empreinte d'image, déjà utilisée par le cadrage « Carte entière » ; avec le nom, 65 % des cartes trouvées | départage les 31 Pikachu |
| Nombre de mots | 8 cartes sur 299 ont un nombre unique ; la photo en lit ± 17 | **inutilisable** |

Les cas difficiles sont couverts sans règle particulière :

- **le titre change de place** (pleine illustration, Méga) : on lit toute la
  carte, sans chercher le titre à un endroit fixe ;
- **pas de PV** (Dresseur, Énergie) : quelques mots de moins, rien d'autre ;
- **« ex »** : un mot lu comme un autre (« Pikachu-ex » ≠ « Pikachu ») ;
- **pleine illustration ou non** : l'empreinte d'image le porte déjà.

### 3.2 Comment ça marche

```mermaid
flowchart LR
  subgraph UNE["Une fois par carte, sur le serveur"]
    V[Visuel du catalogue] --> L1[OCR] --> F[("Fiche : mots, nom,<br/>illustrateur, empreinte d'image")]
    V --> I1[Empreinte d'image] --> F
  end
  subgraph CHAQUE["À chaque carte montrée"]
    P[Photo] --> L2[OCR] --> S{Score de<br/>chaque carte}
    P --> I2[Empreinte d'image] --> S
    S --> R["La meilleure,<br/>si elle devance nettement la 2ᵉ"]
  end
  F --> S
```

La formule :

```
score(carte) =       mots en commun, les mots rares pesant plus    (0 à 1)
             + 0,5 × ressemblance du nom                         (0 à 1)
             + 0,5 × ressemblance de l'illustration              (0 à 1)

ajoutée   si  score(1ʳᵉ) − score(2ᵉ) ≥ 0,08
proposée  sinon (l'utilisateur tranche)
```

« Les mots rares pèsent plus » : « Méga-Sangsue » n'apparaît que sur une carte,
« Pokémon » sur toutes ; le premier compte, le second presque pas.

### 3.3 Mesures

299 cartes, chacune photographiée en simulation : réduite à 420 px de large
(un téléphone 1080p à 20 cm), tournée, floutée, éclairée, compressée en JPEG.
Le moteur est Tesseract, sans rien savoir de la mise en page.

| Méthode | Trouvées sans hésiter | **Erreurs** | 1ʳᵉ juste (sans marge) |
|---|---|---|---|
| Nom seul | 33 % | — | — |
| Nom, puis illustration | 65 % | 3 % | — |
| Texte seul (mots + nom) | 58 % | 4 % | — |
| **Tout ensemble** | **97 %** | **0** | **298 / 299** |
| Tout ensemble, photos plus mauvaises (300 px, plus floues) | 94 % | 1 carte (un Pikachu parmi 31) | 296 / 299 |

**Leçon** : aucun indice ne suffit seul ; ensemble, ils suffisent. L'image
porte la reconnaissance, le texte départage les cartes qui se ressemblent.

**Pas vérifié** : les photos viennent des mêmes visuels que les fiches, ce qui
avantage l'image ; ni reflets, ni holographie, ni perspective. Deux séries
seulement : avec 20 000 cartes, plus de concurrentes (la série choisie dans
l'application réduit la recherche).

---

## 4. Méthode B : l'OCR sur le serveur

Le téléphone envoie une photo recadrée ; un **service indépendant** la lit ;
Kibôtos compare aux fiches (méthode A) et répond.

```mermaid
sequenceDiagram
  participant T as Téléphone
  participant K as Kibôtos (serveur)
  participant O as Service OCR (indépendant)
  T->>T: carte immobile dans le cadre → photo recadrée (≈ 100 Ko)
  T->>K: photo + série affichée
  K->>O: image
  O-->>K: texte lu
  K->>K: comparaison avec les fiches
  K-->>T: la carte, ou 3 propositions
```

### 4.1 Latence : ce que l'utilisateur attend

| Étape | Durée |
|---|---|
| Envoi de la photo (4G) | 0,1 à 0,5 s, selon le réseau (estimé) |
| OCR d'une carte | **0,4 s** (Tesseract, un cœur, mesuré) |
| Comparaison aux fiches d'une série | < 10 ms |
| Réponse | < 0,1 s |
| **Total** | **≈ 0,6 à 1 s par carte** |

### 4.2 Ressources

| Moteur | Par carte | Mémoire | Sur notre serveur (4 cœurs, 1,2 Go libres) |
|---|---|---|---|
| Tesseract 5 | 0,4 s (mesuré) | 150 Mo (mesuré) | tient |
| PaddleOCR PP-OCRv5 « mobile » | 0,6 à 1,75 s par page (documentation) | ≈ 2 Go en pointe (documentation) | ne tient pas |

Débit : 4 cœurs ≈ 10 cartes par seconde pour tous les utilisateurs réunis ;
au-delà, une file d'attente.

**Pour** : marche aussi dans le navigateur (`/mobile/`), pareil sur tous les
téléphones, moteur changé sans nouvelle APK.
**Contre** : réseau obligatoire, ≈ 1 s par carte, charge du serveur partagé,
photos qui transitent (à effacer sitôt lues). Un service séparé (son propre
processus PM2, port local) : s'il tombe, Kibôtos continue.

---

## 5. Téléphone ou serveur

| | Téléphone, moteur web (actuel) | Téléphone, moteur natif | Serveur |
|---|---|---|---|
| Moteur | Tesseract.js | **Google ML Kit** (texte) | Tesseract 5 |
| Latence par lecture | **6 s** (mesuré) | conçu pour le temps réel, **à mesurer** | ≈ 0,6–1 s |
| Réseau | non | non | **oui** |
| Batterie | forte (calcul long) | faible | faible (une photo envoyée) |
| Charge du serveur | aucune | aucune | 0,4 s de calcul par carte |
| Dans le navigateur | oui | **non** (APK seulement) | oui |
| Vrai zoom, mise au point | non | **oui** (caméra native CameraX) | dépend de la page |
| Travail | déjà fait | extension native Android (Java) | un service + une route |

```mermaid
flowchart LR
  subgraph AUJ["Aujourd'hui"]
    W1[Caméra du WebView] --> W2["Tesseract.js<br/>6 s"] --> W3[Référence seule]
  end
  subgraph NAT["Téléphone, natif"]
    N1["CameraX<br/>vrai zoom"] --> N2["ML Kit<br/>temps réel"] --> N3[Empreinte]
  end
  subgraph SER["Serveur"]
    S1[Caméra du WebView] -- photo --> S2["Tesseract 5<br/>0,4 s"] --> S3[Empreinte]
  end
```

---

## 6. Ce que font les autres

- Les scanners récents reconnaissent d'abord **l'image** : un réseau de neurones
  en tire une empreinte, comparée à celle de chaque carte du catalogue. Le
  texte (numéro, code de série) sert à **confirmer** la version exacte. Eyevo
  (Pokémon) le dit ainsi, et des développeurs de scanners le racontent :
  l'un d'eux a abandonné l'OCR comme méthode principale.
- La carte est d'abord **détectée** dans l'image (ses quatre coins), puis
  redressée, puis comparée.
- TCGplayer fait confirmer série, numéro et version avant d'enregistrer.
- Aucun ne publie de mesure de précision comparable.

C'est la méthode A : image d'abord, texte pour départager.

---

## 7. Résumé et recommandation

**La meilleure solution : la méthode A (empreinte), lue sur le téléphone par
un moteur natif.** Le serveur prépare les fiches, et ne lit les photos que pour
la version navigateur, si elle doit garder la caméra.

```mermaid
flowchart LR
  subgraph S["Serveur"]
    CAT[Catalogue] --> FI["Fiches<br/>une fois par carte"] --> DB[(empreintes)]
  end
  subgraph A["APK"]
    CAM["CameraX<br/>vrai zoom, mise au point"] --> MLK["ML Kit<br/>texte"] --> CMP[Comparaison]
    CAM --> IMG[Empreinte d'image] --> CMP
  end
  DB -- "avec la série" --> CMP
  CMP --> UI[Carte ajoutée ou proposée]
```

| Rôle | Choix | Pourquoi |
|---|---|---|
| Texte, téléphone | **Google ML Kit Text Recognition v2**, latin, embarqué | gratuit, hors ligne, fait pour la caméra en direct |
| Texte, serveur | **Tesseract 5** | 0,4 s et 150 Mo mesurés ; PaddleOCR lit mieux, mais ≈ 2 Go ne tiennent pas sur le serveur |
| Image | l'empreinte actuelle, puis un petit modèle d'empreinte si les vraies photos l'exigent | avec le nom, elle trouve déjà 65 % des cartes |
| Caméra | **CameraX**, native | vrai zoom, téléobjectif, mise au point |

Dans l'ordre :

1. **Les fiches** : collection `empreintes`, calculée par le serveur pour
   chaque carte publiée, envoyée avec le deck de la série.
2. **La comparaison** dans l'application, d'abord avec le moteur actuel, pour
   l'essayer sur de **vraies cartes**.
3. **ML Kit et CameraX** dans l'APK.
4. **Le service OCR du serveur**, seulement si le navigateur doit lire les
   cartes.

**Question ouverte (Q10)**, à l'architecte : tout sur le téléphone (rapide,
hors ligne, APK seulement, du code Android natif), ou sur le serveur (un seul
code, navigateur compris, ≈ 1 s et du réseau) ? *Recommandation : le
téléphone pour l'APK ; le serveur seulement si le navigateur doit scanner.*

**Tranchée le 20 décembre 2026 : le téléphone.** CameraX et ML Kit dans
l'APK (2.3.0), Tesseract en repli dans le navigateur, aucun OCR sur le
serveur (`mobile/LECTEUR.md`, section 17 ; `OBJECTIF.md`, Décisions).

### Sources

- Google, ML Kit Text Recognition v2 : <https://developers.google.com/ml-kit/vision/text-recognition/v2>
- Google, taille minimale des caractères : <https://firebase.google.com/docs/ml-kit/android/recognize-text>
- PaddleOCR, PP-OCRv5 : <https://www.paddleocr.ai/latest/en/version3.x/algorithm/PP-OCRv5/PP-OCRv5.html>
- Un développeur de scanner, sur l'iPhone : <https://hackernoon.com/how-i-built-an-on-device-trading-card-scanner-with-apple-vision>
- Eyevo : <https://eyevotcg.com/get/>
- Scanners et prix : <https://www.itechguides.com/scan-first-verify-next-how-apps-track-trading-card-values/>
