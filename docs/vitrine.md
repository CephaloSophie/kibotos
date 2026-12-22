# La vitrine

La page publique de Kibôtos (2.4.0) : **un classeur qu'on feuillette**, en
français et en anglais, servi à `/` aux visiteurs sans session et toujours
à `/decouvrir`. Une application à part : `client/vitrine.html` →
`client/src/vitrine/`. Ce qu'elle montre et pourquoi : `CLAUDE.md` § 21.

## Qui voit quoi

| Adresse | Sans session | Avec session |
|---|---|---|
| `/` | la vitrine | l'application |
| `/decouvrir` | la vitrine | la vitrine (« Bonjour », « Ouvrir ma collection ») |
| une autre page | l'application, qui renvoie vers `/decouvrir?suite=<page>#entrer` | l'application |

- Le serveur choisit à `/` selon la session (`app.js`) et répond avec
  `Vary: Cookie` et `Cache-Control: no-cache` : sans eux, un cache servirait
  la vitrine à un compte connecté, ou l'inverse. Toutes les pages HTML
  partent sans cache.
- L'application renvoie **toujours** vers `/decouvrir`, jamais vers `/` : en
  développement, Vite sert l'application à `/` quelle que soit la session, et
  la boucle serait sans fin.
- Après la connexion, retour à `suite`, accepté seulement s'il commence par
  un seul `/` (`suiteSure()`, `Entrer.jsx`) : jamais vers un autre site.
- **Vérifié par** `server/test/vitrine.test.js` (six cas), qui pose trois
  pages factices grâce à `KIBOTOS_CLIENT_DIST`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `main.jsx` | monte `<Vitrine>` |
| `Vitrine.jsx` | l'ordre des pages (`ORDRE`), leurs ancres (`ANCRES`), les feuillets en double page (`FEUILLETS_DOUBLE`), double ou simple page, langue, session, clavier, molette, menu des pages, intercalaires |
| `Livre.jsx` | **le moteur** : des feuillets qui pivotent en 3D sur la reliure, geste du doigt ou de la souris, rafale de pages |
| `pages.jsx` | le contenu de chaque page, `SECTIONS` (les six intercalaires et leurs couleurs), couverture, dos |
| `Entrer.jsx` | connexion et inscription (page 0), `suiteSure()` |
| `Simulateur.jsx` | la démonstration des sept thèmes mobiles (page 5) |
| `cartes.js` | les cartes simulées de Règne Delta : `imageFloue()`, `fantome()` (la règle de transparence), `FONDU`, `FLOU`, `repartition()` |
| `regne-delta.js` | pour chaque carte, une grille de 3 × 4 couleurs moyennes et le nombre d'exemplaires (instantané du 21 décembre 2026) |
| `textes.js` | `TEXTES.fr` et `TEXTES.en`, de même forme ; `typo()` (espaces insécables du français), `langueInitiale()` |
| `vitrine.css` | tout le style (≈ 1 950 lignes) : papier, reliure, intercalaires, keyframes des sept thèmes (`el-`, `pl-`, `mer-`, `sb-`, `feu-`, `cr-`, `ar-`) |

## Le classeur

- **Ordre** : couverture → page 0 (l'intérieur noir de la couverture :
  connexion, inscription) → 1 → … → 11 (l'intérieur du carton arrière) →
  dos (Cephalo Sophie, avec un **lien**, pas une ressource chargée).
- **Ancres**, les mêmes dans les deux langues : `#entrer`, `#bienvenue`,
  `#classeurs`, `#plusieurs-fois`, `#themes`, `#demonstration`, `#lecteur`,
  `#tableaux-de-bord`, `#collections`, `#echanges`, `#partout`,
  `#commencer`, `#cephalo-sophie`. Un lien ouvre la page ; l'adresse suit
  la page affichée (écouteur `hashchange`).
- **Double page** si la fenêtre fait au moins 900 px de large et qu'une page
  y tient à 340 px ; sinon une page (téléphone, tablette en portrait).
- **Moteur** (`Livre.jsx`) : `etat` = le nombre de feuillets tournés. En
  double page, le verso du feuillet `etat − 1` à gauche, le recto du
  feuillet `etat` à droite ; en page simple, un feuillet par page.
  `perspective()` est dans le `transform` de chaque feuillet et le parent
  n'a pas de `preserve-3d` : c'est `z-index` qui décide quelle feuille passe
  dessus. Les angles sont posés par `requestAnimationFrame`, pas par React.
  Le composant expose `aller(n)`, `suivant()`, `precedent()`, `etat()`,
  `enMouvement()`.
- **Tourner** : boutons, menu des pages, molette (seuil cumulé puis verrou),
  flèches, PageUp / PageDown, Début / Fin, geste (la feuille suit ; elle
  tourne au-delà de 42 % du chemin, ou sur un geste vif). Un saut de
  plusieurs pages passe en rafale.
- **Tailles** : les pages sont mesurées en `cqi`, leur contenu en `em` :
  chacune s'agrandit d'un bloc. Sur un téléphone de moins de 740 px de
  haut, certaines pages défilent en elles-mêmes (`touch-action: pan-y`) ;
  le balayage horizontal tourne toujours la page.
- **Moins de mouvement** demandé : les pages changent sans tourner, la
  démonstration attend qu'on la lance.

## La démonstration et les cartes

- **Aucune image de carte n'est publiée.** `regne-delta.js` ne garde que
  3 × 4 couleurs moyennes par carte ; le navigateur en fait une image de
  3 × 4 pixels, agrandie et floutée (`imageFloue()`). Pour la refaire :
  chaque `public/images/103/NNN.webp` réduit à 63 × 88, flou gaussien de
  rayon 6, moyenne en 3 × 4 ; les quantités lues, **en lecture seule**, dans
  `items`. Le fichier ne suit pas la collection : c'est voulu.
- `Simulateur.jsx` montre le classeur Règne Delta (3 × 3, pochettes
  transparentes) aux couleurs, aux pochettes et à l'animation de page de
  chacun des sept thèmes. Ce sont des **simulations**, pas des captures.
- Les fantômes suivent la règle de `seeThroughPosition` (dos à profondeur
  impaire, recto flou à profondeur paire).

## Langues et polices

- Choix de la langue : `?lang=`, puis `localStorage kb.vitrine.langue`,
  puis la langue du navigateur.
- **Tout texte ajouté l'est dans les deux langues**, avec la même clé dans
  `TEXTES.fr` et `TEXTES.en`.
- EB Garamond (titres, grec compris) et Inter, par npm.

## Limites

- Vérifiée dans Chrome seulement (ordinateur de 1024 à 1920 px, téléphones
  émulés de 360 à 412 px) : ni Firefox, ni Safari, ni un vrai téléphone.
- Mentions légales, CGU et politique de confidentialité n'existent pas
  encore (`docs/juridique.md`, sujet 7) : leur place est au dos et page 0.
