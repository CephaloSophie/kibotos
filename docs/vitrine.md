# La vitrine

La page publique de Kibôtos (2.4.0, refaite en 2.10.0) : **un vrai classeur à
pochettes qu'on feuillette**, avec de vraies cartes dedans, en français et en
anglais, servi à `/` aux visiteurs sans session et toujours
à `/decouvrir`. Une application à part : `client/vitrine.html` →
`client/src/vitrine/`. Ce qu'elle montre et pourquoi : `CLAUDE.md` § 21.

## Qui voit quoi

| Adresse | Sans session | Avec session |
|---|---|---|
| `/` | la vitrine | l'application |
| `/decouvrir` | la vitrine | la vitrine (« Bonjour », « Ouvrir ma collection ») |
| une autre page | l'application, qui renvoie vers `/decouvrir?suite=<page>#entrer` | l'application |

- Le serveur choisit à `/` selon la session (`server/src/app/app.js`) et répond avec
  `Vary: Cookie` et `Cache-Control: no-cache` : sans eux, un cache servirait
  la vitrine à un compte connecté, ou l'inverse. Toutes les pages HTML
  partent sans cache.
- L'application renvoie **toujours** vers `/decouvrir`, jamais vers `/` : en
  développement, Vite sert l'application à `/` quelle que soit la session, et
  la boucle serait sans fin.
- Après la connexion, retour à `suite`, accepté seulement s'il commence par
  un seul `/` (`entree/suiteSure.js`) : jamais vers un autre site.
- **Vérifié par** `server/test/vitrine.test.js` (six cas), qui pose trois
  pages factices grâce à `KIBOTOS_CLIENT_DIST`.

## Rangement

Dans `client/src/vitrine/`. Le vocabulaire y est français : feuillet, planche,
intercalaire, pochette, fiche.

| Dossier | Rôle |
|---|---|
| `main.jsx` · `Vitrine.jsx` | monte la page ; assemble la table, le livre, la barre et les pages |
| `classeur/` | les règles, sans React : l'ordre des pages et leurs ancres (`ordre.js`), les feuillets (`feuillets.js`), simple ou double page (`mesurer.js`), les sept sections et leurs couleurs (`sections.js`), les thèmes filmés (`themes.js`) |
| `livre/` | **le moteur** : `Livre.jsx`, l'état des feuillets (`useFeuillets.js`), le geste (`useGeste.js`), le mouvement et la pose des angles (`mouvement.js`, `scene.js`) |
| `accueil/` | le titre et l'éventail de cartes, classeur fermé |
| `pages/` | une page par fichier ; `pages/elements/` : pochette, fiche, carte, téléphone, animation |
| `visionneuse/` | ce qu'on sort du classeur : une carte, ou le classeur couché en plein écran |
| `barre/` | barre du haut, menu des pages, intercalaires et flèches de la page seule |
| `entree/` | connexion et inscription (page 0) |
| `cartes/` | les 29 cartes posées dans les pochettes ; écrit par `scripts/vitrine/cartes.mjs` |
| `captures/` | les animations et les images de l'application ; écrit par `scripts/vitrine/captures.mjs` |
| `textes/` | `fr.js` et `en.js`, de même forme ; espaces insécables (`typo.js`) ; langue de départ |
| `hooks/` | fenêtre, clavier, molette, navigation, langue, session, démonstration |
| `styles/` | une feuille par partie ; `une-page*.css` : ce qui change quand on ne voit qu'une page |

La vitrine ne prend à l'application que les couvertures de classeurs et la
version.

## Le classeur

- **Ordre** : couverture → page 0 (le carton noir : connexion, inscription) →
  1 → … → 13 (le carton arrière) → dos (Cephalo Sophie, avec un **lien**, pas
  une ressource chargée, et ceux de `/supprimer-mon-compte` et de `/licences`).
- **Sept sections, sept lettres** : Κ Ι Β Ω Τ Ο Σ. Chacune a sa couleur
  (`sections.js`), celle de son intercalaire, de ses fiches et de **la table**
  sous le classeur. Une couleur ajoutée passe la mesure de contraste
  (`client/test/vitrine/couleurs.test.js`), ou le test échoue.
- **Ancres**, les mêmes dans les deux langues : `#entrer`, `#bienvenue`,
  `#classeurs`, `#page-complete`, `#themes`, `#demonstration`, `#plein-ecran`,
  `#ordinateur`, `#lecteur`, `#echanges`, `#votre-classeur`, `#bibliotheque`,
  `#series`, `#commencer`, `#cephalo-sophie`. Un lien ouvre la page ; l'adresse
  suit la page affichée.
- **Deux dispositions, pas trois** : deux pages si la fenêtre fait au moins
  900 px de large et qu'une page y tient à 340 px ; sinon **une page**, la même
  sur un téléphone et sur une tablette debout, les sept intercalaires sous elle,
  entre deux flèches. Un téléphone montre environ 660 px de haut, barres du
  navigateur comprises : c'est ce format qui commande le dessin.
- **Moteur** (`livre/`) : `etat` = le nombre de feuillets tournés. En
  double page, le verso du feuillet `etat − 1` à gauche, le recto du
  feuillet `etat` à droite ; en page simple, un feuillet par page.
  `perspective()` est dans le `transform` de chaque feuillet et le parent
  n'a pas de `preserve-3d` : c'est `z-index` qui décide quelle feuille passe
  dessus. Les angles sont posés par `requestAnimationFrame`, pas par React.
- **Tourner** : boutons, menu des pages, intercalaires, molette (seuil cumulé
  puis verrou), flèches, PageUp / PageDown, Début / Fin, geste (la feuille suit ;
  elle tourne au-delà de 42 % du chemin, ou sur un geste vif). Un saut de
  plusieurs pages passe en rafale. Une carte ou une animation se touche **et**
  se saisit : `data-geste` le dit.
- **Tailles** : les pages sont mesurées en `cqi`, leur contenu en `em`. Un
  appareil remplit sa pochette sans en déborder (`.appareil`, `container-type:
  size`).
- **Moins de mouvement** demandé : les pages changent sans tourner, et une
  animation attend qu'on la lance.

## Ce qu'on y touche

- **Une carte** sort de sa pochette, s'incline sous le doigt ou la souris, et y
  retourne (Échap, la croix, un clic à côté).
- **Une pochette vide** de la page 12 reçoit sa carte : trois touchers, et la
  page est complète.
- **Un thème** se choisit ; le téléphone d'en face le montre, sur Règne Delta
  ou le 30ᵉ Anniversaire. « Coucher le téléphone » ouvre deux pages en plein
  écran ; sur un téléphone tenu debout, l'image est couchée, on le tourne.

## Les vraies cartes et les vraies captures

Rien n'est dessiné : ce sont les cartes des deux séries, et l'application
elle-même, filmée.

- **Les cartes** : `node scripts/vitrine/cartes.mjs --visuels <dossier>`.
- **Les captures** : `npm --prefix client run build`, puis
  `node scripts/vitrine/captures.mjs --visuels <dossier>`. Le script ouvre une
  base jetable et une **collection de démonstration**, pilote Chrome image par
  image et encode par `ffmpeg`. `--seulement <motif>` n'en refait qu'une partie.
  Aucune vraie collection n'est lue.
- **À refaire quand un écran montré change** : un thème, le grand classeur, le
  lecteur, le carnet, le classeur du web.
- **MP4 (H.264) seulement**, sans son, en boucle, jamais plus d'environ 14 Mo au
  total. Une animation n'est demandée au serveur que lorsque sa page est
  ouverte : la couverture n'en charge aucune.
- Ce que cela change en droit : `docs/juridique.md`, sujet 1.

## Langues et police

- Choix de la langue : `?lang=`, puis `localStorage kb.vitrine.langue`,
  puis la langue du navigateur (`textes/langueInitiale.js`).
- **Tout texte ajouté l'est dans les deux langues**, avec la même clé dans
  `textes/fr.js` et `textes/en.js` : un test échoue s'il en manque un.
- Commissioner, par npm, grec compris ; les titres ouvrent son axe `FLAR`.

## Vérifié par

| Test | Ce qu'il prouve |
|---|---|
| `client/test/vitrine/` | ordre des pages, ancres, langues de même forme, contrastes |
| `e2e/vitrine.test.mjs` | feuilleter, saisir la feuille, sortir une carte, finir la page, changer de thème, coucher le téléphone |
| `e2e/vitrine-legibility.test.mjs` | les 16 pages, en deux langues, dans cinq formats : rien de coupé, aucun texte sous 11 px, des cibles assez larges |
| `server/test/vitrine.test.js` | qui reçoit la vitrine, et sans cache |

## Limites

- Vérifiée dans Chrome seulement, téléphones et tablette émulés : ni Firefox, ni
  Safari, ni un vrai téléphone.
- Les animations sont celles de la version filmée : rien ne les refait seul.
- Mentions légales, CGU et politique de confidentialité n'existent pas
  encore (`docs/juridique.md`, sujet 7) : leur place est au dos et page 0.
