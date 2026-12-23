# Kibôtos · maquettes mobiles — le cahier des charges commun

Sept designs **mobiles**, complets et **totalement différents**, chacun inspiré
d'un thème : **électrique**, **plante**, **mer**, **sable**, **feu**,
**craft**, **arcade**. Ce sont des **maquettes interactives**, indépendantes de
l'application : elles servent à choisir une direction pour Kibôtos, pas à être
branchées telles quelles.

Le même cahier des charges vaut pour les sept. Ce qui change, c'est tout le
reste : disposition, navigation, typographie, couleurs, icônes, mouvement.

---

## 1. Où et comment

```
mobile/designs/
  BRIEF.md            ce document
  index.html          la galerie des sept (faite à la fin)
  _shared/data.js     les données — NE PAS MODIFIER
  <id>/               un design : electrique, plante, mer, sable, feu, craft, arcade
    index.html
    styles.css
    app.js
    favicon.svg
    fonts/            .woff2 copiés depuis mobile/node_modules/@fontsource*/files (sous-ensemble latin)
    README.md         la fiche du design (section 8)
```

- **HTML, CSS et JavaScript simples**, sans étape de compilation, sans
  framework, **sans module ES** (`<script src>` classiques : la page doit aussi
  s'ouvrir en `file://`).
- Données : `<script src="../_shared/data.js"></script>` puis `window.KIBOTOS`.
  Image d'une carte : `KIBOTOS.imageBase + carte.image`.
- **Aucun lien externe** : pas de CDN, pas de Google Fonts, pas d'image
  distante. Les polices sont déjà installées par npm dans
  `mobile/node_modules/@fontsource*/` (liste en section 6) : copier les
  fichiers `*latin-*.woff2` utiles dans `<id>/fonts/` (ni `latin-ext`, ni
  autres sous-ensembles) et les déclarer en `@font-face`.
- **Icônes dessinées pour le thème**, en SVG (un `<svg>` de symboles dans la
  page, `<use href="#…">`). Aucune bibliothèque d'icônes.
- Servir : `npm --prefix mobile run designs` → `http://127.0.0.1:4180/`.
- **Ne rien modifier hors de son dossier `<id>/`** : sept designs se font en
  parallèle. Ne pas toucher à l'application, au serveur, à la base, à
  `_shared/`, ni lancer `npm install`.

## 2. Les écrans et les adresses — contrat vérifié

Navigation par le hash. Le vérificateur ouvre chaque adresse directement :

| Adresse | Écran |
|---|---|
| `#/accueil` | tableau de bord |
| `#/accueil?menu=1` | le **menu** ouvert (s'il se replie ; sinon, son état déployé) |
| `#/series` | Mes séries — l'étagère des classeurs |
| `#/classeur/N` | le classeur de la série 103, **page N** (1 à 16) |
| `#/classeur/N?reglages=1` | la même page, réglages ouverts |
| `#/cartes` | Mes cartes — grille, recherche, filtres |
| `#/cartes?filtres=1` | filtres ouverts |
| `#/carte/51` | la fiche de la carte n° 51 (index) |
| `#/ajout` | la fenêtre d'ajout de cartes |

Une adresse inconnue ou vide mène à `#/accueil`. **Tourner une page du
classeur met à jour l'adresse** (`#/classeur/2`…), et la **flèche → du
clavier** tourne la page (← la précédente) : c'est vérifié.

## 3. Ce que chaque écran doit montrer

**Le menu** — c'est la signature du design, il doit être **unique** (section 5).
Il mène à : Accueil, Mes séries, Classeur, Mes cartes, et à l'action
principale **Ajouter des cartes**. Il donne aussi accès, d'une façon ou d'une
autre, aux entrées secondaires : Doublons, Favoris, Inventaire, Échanges,
Historique, Catalogue des séries, Importer / sauvegarder, Fonctionnalités
(elles peuvent ne mener nulle part). Utilisable **d'une main**, au pouce.

**Accueil** — les compteurs avec **ces mots exacts** (voir section 4), lus
dans `KIBOTOS.totals` — jamais écrits en dur, la collection bouge (au
15 décembre : cartes différentes **106 / 141**, exemplaires **351**, cartes
en double **84**, exemplaires en trop **245**, manquantes **35**, valeur
**98,24 €**) ; la progression ; quelques pièces : la plus chère possédée, la plus
répétée, la dernière arrivée ; un petit graphique (répartition par nombre
d'exemplaires, ou par rareté) — **une seule teinte, chaque barre porte sa
valeur écrite**.

**Mes séries** — une étagère de **classeurs** : chaque série a sa couleur
(`series[].theme`, clé de `binderThemes` — le design peut la réinterpréter
dans son style, mais chaque série reste reconnaissable à sa couleur), son nom,
son code, son surnom s'il existe, sa progression, « ×N » si elle est faite
plusieurs fois. Les séries `demo: true` sont fictives : elles remplissent
l'étagère ; les ouvrir mène au classeur de la 103.

**Classeur** — **une seule page à la fois**, 3 × 3 pochettes (`binder.rows`,
`binder.cols`), cartes dans l'ordre des numéros (page N = cartes
`(N−1)×9+1` à `N×9`) :
- carte possédée : son image ; badge « ×N » si `qty > 1` ;
- carte manquante : pochette vide, à la manière du thème, avec son numéro ;
- « Page N sur 16 », précédente / suivante (grandes cibles), **balayage du
  doigt**, flèches du clavier ;
- une **animation de page** propre au thème — désactivée si
  `prefers-reduced-motion: reduce` ;
- **réglages** (dans une feuille, un panneau, ce que le thème suggère) :
  l'option à cocher **« Marquer les pages complètes »** (une page complète =
  toutes ses pochettes garnies → une marque visible sur la page), la **carte
  des pages** (16 cases avec leur statut et leur jauge : « N complètes ·
  X incomplètes · Y vides », un toucher y mène) et **« Aller à la prochaine
  manquante »**.

**Mes cartes** — grille des cartes ; recherche (nom ou numéro) ; filtres
**Toutes / Possédées / Manquantes / En double** ; tri **numéro, valeur,
quantité, date** ; filtre par liste de favoris. Les filtres vivent dans un
élément du thème **qui ne cache pas la grille** en entier. Ils marchent pour
de vrai (sur les données).

**Fiche carte** — grande image (la carte n'est jamais déformée : rapport
63 × 88), nom, numéro, rareté, illustrateur, valeur, nombre d'exemplaires,
favoris ; actions « Ajouter un exemplaire », « Favori » (peuvent rester
locales).

**Ajout de cartes** — un champ qui accepte « 51/103 », « 51 » ou un nom, avec
suggestions ; un lot de **10 lignes au plus** ; **la dernière carte saisie
remonte en tête** de la liste (nouvelle ou incrémentée) ; + / − par ligne ;
« Valider le lot ». Tout reste en mémoire (rien n'est enregistré).

## 4. Le vocabulaire — non négociable

| Mot | Ce qu'il compte | Au 15 décembre |
|---|---|---|
| exemplaires | tout ce qui est détenu, doublons compris | 351 |
| cartes différentes | une carte compte une fois | 106 |
| en un seul exemplaire | cartes sans doublon | 22 |
| cartes en double | cartes détenues plus d'une fois | 84 |
| exemplaires en double | leurs exemplaires, tous comptés | 329 |
| exemplaires en trop | au-delà du premier | 245 |
| manquantes | catalogue − cartes différentes | 35 |

Interface **en français**. Nombres à la française (`98,24 €`, `1 215,14 €`).

## 5. L'exigence de différence

Les sept designs seront posés **côte à côte**. Ils doivent être différents
dans **tout** : grammaire de mise en page, navigation, typographie, palette,
forme des icônes, matières, mouvement, façon de montrer une pochette vide,
façon d'ouvrir les filtres.

- **Pas de gabarit d'application ordinaire.** Une barre de cinq onglets en
  bas, sans réinvention, est refusée. Le menu est un **objet du thème** :
  il a sa forme, son geste, son animation, sa place à portée de pouce.
- **Le thème est une matière, pas un décor collé.** Il doit se sentir dans la
  structure (comment on tourne une page, comment une page complète se
  célèbre), pas seulement dans un fond d'écran.
- **Beau, et d'abord lisible.** Le thème ne doit jamais coûter la lecture des
  cartes ni des chiffres.

## 6. Qualité exigée

- Format **téléphone, portrait** : impeccable de **360 à 430 px** de large ;
  aucun débordement horizontal ; zones sûres (`env(safe-area-inset-*)`).
- **Cibles tactiles ≥ 44 px** ; champs en **16 px** au moins (sinon iOS zoome).
- **Contraste** : texte ≥ 4,5:1, bords de contrôle et indicateurs ≥ 3:1 —
  **mesurés**, et notés dans le README du design.
- `prefers-reduced-motion` respecté ; focus visible ; `aria-label` sur ce qui
  n'a pas de texte ; un `favicon.svg`.
- **Pas d'emprunt à Pokémon** : ni logo, ni Poké Ball, ni symboles d'énergie
  ou de type. Électrique, plante, mer, feu sont des **matières du monde
  réel** — courant, végétal, océan, braise — pas des types de jeu. Les images
  des cartes, elles, s'affichent normalement : c'est le contenu.
- Le mot-symbole **Kibôtos** (et ΚΙΒΩΤΟΣ si le design le veut) dessiné dans
  le style du thème.

**Polices installées** (`mobile/node_modules/`) — chaque design choisit les
siennes ; deux designs ne doivent pas avoir la même police principale :
`@fontsource-variable/` anybody, big-shoulders-display, bricolage-grotesque,
caveat, cinzel, fraunces, inter, jetbrains-mono, manrope, outfit,
pixelify-sans, recursive, red-hat-display, sora, space-grotesk, syne,
unbounded — `@fontsource/` dm-serif-display, gloock, instrument-serif,
press-start-2p, special-elite, vt323, young-serif.

## 7. Vérifier

```bash
npm --prefix mobile install            # une fois : puppeteer-core, polices
npm --prefix mobile run check -- <id>  # Chrome doit être installé (CHROME_PATH sinon)
npm --prefix mobile run planche -- <id>
```

Il ouvre les dix adresses à 390, 360 et 430 px, et signale erreurs, liens
externes, fichiers manquants, débordements, images cassées, cibles trop
petites, et le contrat de la flèche →. Captures dans `mobile/.captures/<id>/`
(non suivi par git) ; `planche` les rassemble en une seule image.
**Zéro problème exigé**, puis **regarder chaque capture** et corriger ce qui
n'est pas beau : chevauchements, textes coupés, vides, alignements.

## 8. La fiche du design (`<id>/README.md`)

Le concept en deux phrases ; le menu et son geste ; le classeur (pochette vide,
page qui tourne, page complète) ; les filtres ; la palette avec les contrastes
mesurés ; la typographie ; la grammaire des icônes ; le mouvement ; ce qui le
rend unique ; ce qui resterait à faire pour l'intégrer à l'application.
