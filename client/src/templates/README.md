# Modèles d'affichage

Un **modèle** décide de tout ce qui se voit, sans toucher aux écrans : couleurs,
polices, rayons, ombres, mouvement, et la **disposition** selon l'appareil
(navigation latérale, rail ou onglets ; fenêtre centrée, feuille ou plein
écran ; classeur en une ou deux pages).

Deux modèles sont livrés :

| Modèle | Esprit |
|---|---|
| `studio` (par défaut) | Ardoise nocturne, or réservé à l'action et à la sélection, données en bleu. Rayons doux, mouvement « rise ». |
| `atelier` | Papier chaud, encre graphite, sarcelle. Angles nets, aplats, fondus, feuille de classeur qui glisse. Dupliqué de `studio` selon la procédure ci-dessous. |

## Les fichiers

```
templates/
  README.md             ce document
  index.js              registre : TEMPLATES, DEFAULT_TEMPLATE_ID, getTemplate(id)
  TemplateProvider.jsx  contexte React, useTemplate(), usePresence(), détection d'appareil
  RouteTransition.jsx   enveloppe animée des pages (changement de route)
  TemplatePicker.jsx    choix du modèle (vignettes sombre / clair)
  base.css              mécanique commune : coquille, fenêtres, feuille de classeur, tactile
  check-contrast.mjs    vérification des contrastes d'un modèle (script Node)
  studio/
    tokens.css          variables CSS du modèle (thèmes clair et sombre, densités)
    config.js           disposition par appareil et style de mouvement
  atelier/
    tokens.css
    config.js
```

**Partage des rôles** — rien ne doit déborder d'une case à l'autre :

- `tokens.css` dit **à quoi ça ressemble** (valeurs) ;
- `config.js` dit **comment c'est disposé** (choix parmi des listes fermées) ;
- `base.css` dit **comment ça marche** : il ne contient aucune couleur, durée
  ou rayon en dur, il lit les variables du modèle. On n'y touche pas pour
  changer de style.

## Comment ça s'enchaîne

1. `TemplateProvider` lit le modèle enregistré (`localStorage.template`, sinon
   `studio`) et calcule le **profil d'appareil**.
2. Il pose sur `<html>` :

   | Attribut | Valeurs | D'où |
   |---|---|---|
   | `data-template` | `studio`, `atelier`… | modèle choisi |
   | `data-device` | `phone`, `phoneLandscape`, `tablet`, `tabletLandscape`, `desktop` | écran |
   | `data-orientation` | `portrait`, `landscape` | écran |
   | `data-pointer` | `coarse` (tactile), `fine` | écran |
   | `data-nav` | `sidebar`, `rail`, `tabs` | `config.devices[device].nav` |
   | `data-modal` | `dialog`, `sheet`, `fullscreen` | `config.devices[device].modal` |
   | `data-density` | `compact`, `regular`, `comfortable` | `config.devices[device].density` |
   | `data-motion-page` | `rise`, `fade`, `none` | `config.motion.page` |
   | `data-motion-modal` | `pop`, `sheet` | `config.motion.modal` |
   | `data-motion-leaf` | `turn`, `slide` | `config.motion.leaf` |

3. `tokens.css` répond à `data-template` (et à la classe `dark` posée par
   `useTheme`) ; `base.css` répond aux autres attributs.
4. Les composants qui doivent changer de **structure** (et pas seulement de
   style) lisent `useTemplate().profile` : `Layout` pour la navigation,
   `Modal` pour la présentation, `Binder` pour le nombre de pages.

Les attributs sont posés une première fois dès le chargement du module, avant
le premier rendu : pas de bascule visible au démarrage.

### Profils d'appareil

Le premier profil qui s'applique l'emporte, dans cet ordre :

| Profil | Condition | Exemples |
|---|---|---|
| `phoneLandscape` | paysage, hauteur < 500 px, et (tactile et largeur < 1024 px, ou largeur < 700 px) | iPhone couché 852 × 393, Pixel couché 915 × 412 |
| `phone` | largeur < 640 px | iPhone debout 393 × 852, fenêtre de 600 px |
| `tablet` | portrait et largeur < 1024 px, ou portrait tactile < 1280 px | iPad mini debout 744 × 1133, iPad Pro 12,9″ debout |
| `tabletLandscape` | paysage et largeur < 1024 px, ou paysage tactile < 1280 px | iPad Air couché 1180 × 820, fenêtre de 900 px |
| `desktop` | le reste | portable 1280 × 800, iPad Pro 12,9″ couché |

Pourquoi ces seuils :

- **640 et 1024** sont les préfixes `sm:` et `lg:` de Tailwind, utilisés dans
  tous les composants : profil JS et classes CSS basculent au même pixel.
- **Hauteur 500** : le plus grand téléphone couché offre ~430 px de haut, la
  plus petite tablette couchée ~740. Un téléphone couché reste un téléphone.
- **Pointeur tactile** : une fenêtre de bureau écrasée par les outils de
  développement (1280 × 420) n'est pas un téléphone ; un iPad Pro debout
  (1024 px) est une tablette, pas un ordinateur.

## Éditer un modèle

Tout se fait dans `<modèle>/tokens.css` et `<modèle>/config.js`.

### tokens.css

Trois sortes de blocs :

```css
[data-template="studio"] { … }                       /* clair + tout ce qui ne dépend pas du thème */
[data-template="studio"].dark { … }                  /* sombre : couleurs, ombres, voile, halo */
[data-template="studio"][data-density="compact"] { … }  /* marges de page selon la densité */
```

Règle : **gabarits et mouvement ne se déclarent que dans le premier bloc.**
Le bloc sombre ne redéfinit que des couleurs (et ce qui en dépend : ombres,
voile, halo).

| Je veux changer… | Variables |
|---|---|
| les fonds | `--surface-0` (page) → `--surface-3` (le plus en relief) |
| le texte | `--text-1` (principal), `--text-2` (secondaire), `--text-3` (discret) |
| les traits | `--line` (séparateurs, décoratif), `--line-strong` (bords de contrôles, ≥ 3:1) |
| l'accent | `--accent` (anneau de focus, liens), `--c-accent` (texte accentué), `--tpl-selected-*` (état sélectionné), famille `--color-volt-*` (classes `bg-volt-400`…) |
| le bouton principal | `--tpl-primary-bg` (couleur ou dégradé), `--tpl-primary-fg`, `--tpl-primary-shadow` |
| les couleurs de statut | `--c-aqua`, `--c-mint`, `--c-rose`, `--c-violet` et `--color-aqua-*`, `--color-mint-*`… |
| les graphiques | `--viz-1` → `--viz-5`, `--viz-track`, `--viz-grid` |
| les polices | `--tpl-font-sans`, `--tpl-font-display`, `--tpl-font-features`, `--tpl-heading-weight`, `--tpl-heading-tracking` |
| les arrondis | `--tpl-radius-control`, `-card`, `-panel`, `-dialog`, `-sheet`, `--tpl-binder-radius`, et l'échelle Tailwind `--radius-md` → `--radius-3xl` |
| les ombres | `--shadow-card`, `--tpl-shadow-lift`, `--tpl-shadow-dialog` |
| le fond décoratif | `--tpl-backdrop` (`none` pour aucun halo) |
| le voile des fenêtres | `--tpl-scrim-color`, `--tpl-scrim-opacity`, `--tpl-scrim-blur` |
| les tailles de coquille | `--tpl-sidebar-width`, `--tpl-rail-width`, `--tpl-header-height(-landscape)`, `--tpl-tabbar-height(-landscape)`, `--tpl-touch-target`, `--tpl-dialog-width-sm/md/lg/xl` |
| les marges de page | `--tpl-page-pad-x/-top/-bottom`, `--tpl-section-gap`, `--tpl-page-max` (par densité) |
| le mouvement | `--tpl-page-*`, `--tpl-dialog-*`, `--tpl-sheet-*`, `--tpl-scrim-duration`, `--tpl-exit-duration`, `--tpl-leaf-*` |
| le classeur | `--tpl-binder-shell`, `--tpl-binder-cover`, `--tpl-leaf-shade` |
| la barre du navigateur mobile | `--tpl-theme-color` |

Tailwind v4 lit ses couleurs, polices et rayons **par variable** :
redéfinir `--color-volt-400`, `--font-display` ou `--radius-2xl` dans un
modèle change toutes les classes `bg-volt-400`, `font-display`, `rounded-2xl`
de l'application, sans toucher un composant. (Exception : `shadow-lift` est
compilé en dur ; utiliser `--tpl-shadow-lift`.)

Le bloc « Pont de compatibilité » rabat `slate-*`, `amber-*`, `emerald-*`,
`rose-300/400` sur les variables sémantiques : les écrans Inventaire et
Échanges les emploient encore et seraient illisibles en thème clair sans lui.
À garder tant que ces écrans n'ont pas été repris.

### config.js

```js
export default {
  id: 'studio',                       // = nom du dossier = valeur de data-template
  label: 'Studio',
  description: 'Une phrase.',
  preview:      { background, surface, accent, text },   // vignette, thème sombre
  previewLight: { background, surface, accent, text },   // vignette, thème clair
  devices: {
    phone:           { nav, modal, binderMaxSpread, density },
    phoneLandscape:  { … },
    tablet:          { … },
    tabletLandscape: { … },
    desktop:         { … },
  },
  motion: { page, modal, leaf },
};
```

| Clé | Valeurs | Effet |
|---|---|---|
| `nav` | `sidebar` · `rail` · `tabs` | barre latérale complète · colonne d'icônes à libellé court · onglets en bas + feuille « Plus » |
| `modal` | `dialog` · `sheet` · `fullscreen` | fenêtre centrée · feuille qui monte du bas · plein écran |
| `binderMaxSpread` | `1` · `2` | nombre maximal de pages de classeur côte à côte ; un téléphone couché (`phoneLandscape`) en montre deux |
| `density` | `compact` · `regular` · `comfortable` | marges de page (`--tpl-page-pad-*`) |
| `motion.page` | `rise` · `fade` · `none` | entrée d'une page |
| `motion.modal` | `pop` · `sheet` | entrée d'une fenêtre centrée (la feuille monte toujours) |
| `motion.leaf` | `turn` · `slide` | feuille de classeur qui pivote sur la reliure · qui glisse à plat |

Une valeur inconnue ou un profil oublié ne casse rien : `index.js` emprunte le
profil voisin le plus proche (téléphone couché → téléphone, tablette →
tablette couchée…), puis une valeur sûre.

### Imprimer

Un écran qui s'imprime pose un `.tpl-print-only` : à l'impression, lui seul
sort, en noir sur blanc (`base.css`). À l'écran, il ne se voit pas. Le carnet
d'échange s'en sert.

### Règles à tenir

- **Contraste** : texte ≥ 4,5:1 sur toutes les surfaces où il apparaît ;
  bords de contrôles, anneau de focus, indicateur d'état ≥ 3:1. Dans les
  **deux** thèmes.
- **Graphiques** (CLAUDE.md § 8) : `--viz-1` → `--viz-5` est une rampe
  **d'une seule teinte**. Fond clair : du plus clair au plus foncé (« plus » =
  plus d'encre). Fond sombre : du plus foncé au plus clair (« plus » = plus de
  lumière). Viser 3:1 pour chaque pas contre la surface et la piste.
- **Aucun lien externe** : polices `Inter Variable`, `Outfit Variable` (npm) ou
  polices système ; aucune image distante.
- **Mouvement réduit** : rien à faire, `base.css` rend toutes les animations
  instantanées si le système le demande.

### Vérifier

```sh
node client/src/templates/check-contrast.mjs          # tous les modèles
node client/src/templates/check-contrast.mjs studio   # un seul
```

Le script lit `tokens.css`, compose les teintes translucides sur leur surface,
mesure chaque couple et le sens de l'échelle des graphiques. Il sort en erreur
si un couple passe sous son seuil.

## Dupliquer un modèle, pas à pas

Exemple : créer `nuit` à partir de `studio`. (C'est exactement ainsi qu'a été
créé `atelier`.)

1. **Copier le dossier.**

   ```sh
   cd client/src/templates
   cp -r studio nuit
   ```

   L'identifiant : minuscules, chiffres et tirets — il sert de sélecteur CSS
   et de valeur enregistrée.

2. **Renommer le sélecteur** partout dans la feuille copiée.

   ```sh
   sed -i 's/data-template="studio"/data-template="nuit"/g' nuit/tokens.css
   grep -c 'data-template="studio"' nuit/tokens.css    # doit afficher 0
   ```

3. **Renommer dans `nuit/config.js`** : `id: 'nuit'` (identique au nom du
   dossier), `label`, `description`, `preview`, `previewLight`.

4. **L'inscrire au registre** dans `index.js` — deux imports et une entrée :

   ```js
   import './nuit/tokens.css';
   import nuit from './nuit/config.js';
   …
   export const TEMPLATES = Object.freeze([studio, atelier, nuit].map(normalize));
   ```

5. **Changer ce qui doit changer** dans `nuit/tokens.css` (couleurs, rayons,
   mouvement…) et `nuit/config.js` (disposition par appareil, `motion`).
   Repartir des tableaux de « Éditer un modèle ».

6. **Vérifier** : `node client/src/templates/check-contrast.mjs nuit`.

7. **L'essayer** : le choisir dans le sélecteur de modèle (`TemplatePicker`),
   ou depuis la console du navigateur :
   `localStorage.setItem('template', 'nuit'); location.reload();`

Pour en faire le modèle par défaut : `DEFAULT_TEMPLATE_ID = 'nuit'` dans
`index.js`, et `data-template="nuit"` sur `<html>` dans `client/index.html`.

## Contrat avec l'application

Ce que les composants utilisent ; à connaître avant de renommer quoi que ce
soit dans `base.css`.

### React

| Export | Rôle |
|---|---|
| `TemplateProvider` | à placer autour de l'application (dans `main.jsx`) |
| `useTemplate()` | `{ id, template, templates, setTemplate, device, orientation, pointer, profile, motion }` |
| `usePresence(open)` | `{ mounted, state }` : garde une fenêtre montée pendant sa sortie |
| `useDeviceEnvironment()` | `{ device, orientation, pointer }` seul, sans modèle |
| `RouteTransition` | enveloppe des pages, rejoue l'entrée à chaque changement de chemin |
| `TemplatePicker` | choix du modèle |

### Classes de `base.css`

| Classe | Où |
|---|---|
| `tpl-main`, `tpl-page` | conteneur principal et colonne de lecture (laissent la place à la navigation) |
| `tpl-sidebar` | barre latérale complète |
| `tpl-rail`, `tpl-rail-item`, `tpl-rail-pill`, `tpl-rail-divider` | rail ; l'état courant se lit sur `aria-current="page"` (posé par `NavLink`) |
| `tpl-header` | en-tête compact (téléphone, tablette en onglets) |
| `tpl-tabbar`, `tpl-tabbar-row`, `tpl-tab`, `tpl-tab-pill` | barre d'onglets |
| `tpl-toasts` | pile de notifications (remonte au-dessus des onglets) |
| `tpl-route` | posée par `RouteTransition` |
| `tpl-overlay` + `data-presentation` / `data-size` / `data-state` | fond de fenêtre |
| `tpl-scrim`, `tpl-panel`, `tpl-sheet-handle` | voile, fenêtre, poignée de feuille |
| `tpl-leaf-lift-*`, `tpl-leaf-land-*`, `tpl-leaf-beneath`, `tpl-leaf-covered` | la feuille qui tourne : la face qui se lève, celle qui retombe, la page qui se découvre, celle qui se fait couvrir |
| `tpl-hit` | agrandit la zone tactile d'un petit contrôle à 44 px (pointeur tactile seulement) |

Les classes `tpl-*` ne sont rangées dans aucune couche CSS : elles l'emportent
sur un utilitaire Tailwind qui réglerait la même propriété sur le même
élément. Ne pas les combiner.

### Variables lues hors du modèle

Les composants et `index.css` lisent directement : `--surface-*`, `--line`,
`--line-strong`, `--text-*`, `--accent`, `--accent-soft`, `--c-*`, `--viz-*`,
`--shadow-card`, `--glass`, `--tpl-primary-*`, `--tpl-selected-*`,
`--tpl-text-gradient`, `--tpl-backdrop`, `--tpl-font-features`,
`--tpl-heading-*`, `--tpl-binder-shell`, `--tpl-binder-radius`. Un nouveau
modèle doit **toutes** les définir — le plus sûr est de partir d'une copie.

La couverture du classeur ne vient pas du modèle mais de la **couleur de
catalogue** de chaque série (`client/src/features/binders/domain/binderThemes.js`) :
`--tpl-binder-cover` n'est plus lu.
