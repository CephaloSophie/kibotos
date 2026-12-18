/*
 * Couvertures de classeur : une par niveau d'une série (section 7 de CLAUDE.md).
 *
 * La liste des clés doit rester identique à BINDER_THEMES dans
 * server/src/lib.js, qui refuse toute autre valeur, et à celle de
 * mobile/app/www/kb/kb.js : server/test/binder-themes.test.js le vérifie.
 *
 * Chaque couverture est un dégradé `from` → `to`, sous un grain discret, et
 * pour une matière sous sa `texture`. `ink` écrit le texte : ≥ 4,5:1 sur tout
 * le fond, grain et matière compris, et sous l'étiquette du nom (claire pour
 * une couverture `light`, sombre sinon). `accent` sert à la jauge et au code :
 * ≥ 3:1. `overlays` décrit ce que la texture pose sur le fond, pour que le test
 * mesure les pires cas. Une couverture ajoutée passe la même mesure.
 *
 * Une texture n'est qu'une liste d'images (dégradés), sans position ni taille :
 * les thèmes mobiles la posent dans `background-image` comme dans `background`.
 */
export const BINDER_THEMES = [
  { key: 'classique', label: 'Classique', from: '#4a3a22', to: '#1c160d', ink: '#fbf3e2', accent: '#f5b83d' },
  { key: 'ecarlate', label: 'Écarlate', from: '#c22a33', to: '#6a0f18', ink: '#ffffff', accent: '#ffd36b' },
  { key: 'ocean', label: 'Océan', from: '#1a63b8', to: '#0b2b5c', ink: '#ffffff', accent: '#8fdcff' },
  { key: 'foret', label: 'Forêt', from: '#24724a', to: '#0e3520', ink: '#ffffff', accent: '#b9ef8c' },
  { key: 'soleil', label: 'Soleil', from: '#f6c431', to: '#d98b0b', ink: '#2a1800', accent: '#5a3300', light: true },
  { key: 'amethyste', label: 'Améthyste', from: '#7a3fbe', to: '#33135c', ink: '#ffffff', accent: '#f0c8ff' },
  { key: 'corail', label: 'Corail', from: '#c24129', to: '#8a2026', ink: '#ffffff', accent: '#ffe7b8' },
  { key: 'glace', label: 'Glace', from: '#cdeef7', to: '#82bfd8', ink: '#082c3b', accent: '#0b4a66', light: true },
  { key: 'nuit', label: 'Nuit', from: '#252c50', to: '#090b18', ink: '#eef1ff', accent: '#a9b8ff' },
  { key: 'rose', label: 'Rose', from: '#c43a74', to: '#7c1248', ink: '#ffffff', accent: '#ffe0ee' },
  { key: 'ardoise', label: 'Ardoise', from: '#5a6372', to: '#262b33', ink: '#ffffff', accent: '#dfe6ef' },
  { key: 'cuivre', label: 'Cuivre', from: '#a65c2c', to: '#57290f', ink: '#ffffff', accent: '#ffd8a6' },
  { key: 'bordeaux', label: 'Bordeaux', from: '#7a1730', to: '#3d0814', ink: '#ffffff', accent: '#ffc9a8' },
  { key: 'lagon', label: 'Lagon', from: '#0b6f73', to: '#063c45', ink: '#ffffff', accent: '#9ff3e6' },
  { key: 'menthe', label: 'Menthe', from: '#c4f1de', to: '#86d8b8', ink: '#06372a', accent: '#0b5a44', light: true },
  { key: 'lavande', label: 'Lavande', from: '#e2d9f7', to: '#ae9ddf', ink: '#24124a', accent: '#43307a', light: true },
  {
    key: 'or', label: 'Or', from: '#f0d27a', to: '#c4972e', ink: '#2a1a00', accent: '#4a2e00', light: true, matiere: true,
    texture: 'linear-gradient(160deg, rgba(255,255,255,0.30) 0%, transparent 28%, rgba(255,255,255,0.18) 52%, transparent 68%)',
    overlays: [['#ffffff', 0.3]],
  },
  {
    key: 'argent', label: 'Argent', from: '#eceff3', to: '#aab2bd', ink: '#14181f', accent: '#2d3b4f', light: true, matiere: true,
    texture: 'linear-gradient(160deg, rgba(255,255,255,0.30) 0%, transparent 28%, rgba(255,255,255,0.18) 52%, transparent 68%)',
    overlays: [['#ffffff', 0.3]],
  },
  {
    key: 'cuir', label: 'Cuir', from: '#7a4a2a', to: '#3e2415', ink: '#fbeedd', accent: '#f1c27d', matiere: true,
    texture: 'repeating-linear-gradient(33deg, rgba(0,0,0,0.18) 0 1px, transparent 1px 3px), repeating-linear-gradient(-57deg, rgba(255,255,255,0.07) 0 1px, transparent 1px 4px)',
    overlays: [['#000000', 0.18], ['#ffffff', 0.07]],
  },
  {
    key: 'kraft', label: 'Kraft', from: '#d2ae78', to: '#b48b52', ink: '#241505', accent: '#3f260b', light: true, matiere: true,
    texture: 'repeating-linear-gradient(17deg, rgba(90,60,20,0.10) 0 1px, transparent 1px 4px), repeating-linear-gradient(-31deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 6px)',
    overlays: [['#5a3c14', 0.1], ['#ffffff', 0.08]],
  },
  {
    key: 'carbone', label: 'Carbone', from: '#2e3239', to: '#121418', ink: '#f2f4f7', accent: '#7fd1ff', matiere: true,
    texture: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.35) 0 2px, transparent 2px 4px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 4px)',
    overlays: [['#ffffff', 0.06], ['#000000', 0.35]],
  },
  {
    key: 'holo', label: 'Holographique', from: '#1b1840', to: '#0c1a33', ink: '#ffffff', accent: '#ffe27a', matiere: true,
    texture: 'linear-gradient(115deg, rgba(255,110,200,0.26), rgba(110,220,255,0.26) 35%, rgba(170,255,140,0.22) 60%, rgba(255,230,120,0.24) 85%)',
    overlays: [['#ff6ec8', 0.26], ['#6edcff', 0.26], ['#aaff8c', 0.22], ['#ffe678', 0.24]],
  },
  {
    key: 'denim', label: 'Denim', from: '#3b5f8f', to: '#1f3557', ink: '#ffffff', accent: '#ffd27a', matiere: true,
    texture: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 3px), repeating-linear-gradient(45deg, rgba(0,0,0,0.12) 0 1px, transparent 1px 3px)',
    overlays: [['#ffffff', 0.08], ['#000000', 0.12]],
  },
  {
    key: 'marbre', label: 'Marbre', from: '#f2f0ec', to: '#d6d3cc', ink: '#1d1d22', accent: '#5b5140', light: true, matiere: true,
    texture: 'linear-gradient(125deg, transparent 38%, rgba(120,120,130,0.20) 40%, transparent 43%), linear-gradient(35deg, transparent 60%, rgba(120,120,130,0.16) 62%, transparent 65%), linear-gradient(80deg, transparent 20%, rgba(120,120,130,0.12) 21.5%, transparent 23%)',
    overlays: [['#787882', 0.2]],
  },
];

/** Grain du carton, commun à toutes les couvertures (mesuré à 4 % de blanc). */
export const COVER_GRAIN = 'repeating-linear-gradient(45deg, rgba(255,255,255,0.04) 0 1px, transparent 1px 7px)';
export const COVER_GRAIN_OVERLAY = ['#ffffff', 0.04];
/** Fond de l'étiquette du nom : claire sur une couverture claire, sombre sinon. */
export const labelWindow = (theme) => (theme.light ? 'rgba(255,255,255,0.32)' : 'rgba(0,0,0,0.20)');
export const LABEL_OVERLAYS = { light: ['#ffffff', 0.32], dark: ['#000000', 0.2] };

/** Ce qui peut s'afficher sur une couverture, et la mise en page. Mêmes clés que server/src/lib.js. */
export const COVER_LAYOUTS = [
  { key: 'classique', label: 'Classique', hint: 'Étiquette en bas, jauge dessous' },
  { key: 'bandeau', label: 'Bandeau', hint: 'Titre sur une bande en travers' },
  { key: 'tranche', label: 'Tranche', hint: 'Titre debout, comme sur un dos' },
  { key: 'centre', label: 'Centrée', hint: 'Grand pourcentage au milieu' },
];
export const COVER_FIELDS = [
  { key: 'serie', label: 'Nom de la série' },
  { key: 'code', label: 'Code' },
  { key: 'pourcentage', label: 'Pourcentage' },
  { key: 'cartes', label: 'Cartes' },
  { key: 'fois', label: 'Nombre de fois' },
  { key: 'valeur', label: 'Valeur' },
];
export const DEFAULT_SHOW = ['serie', 'code', 'pourcentage', 'cartes', 'fois'];
export const COVER_TITLE_MAX = 40;

const BY_KEY = Object.fromEntries(BINDER_THEMES.map((t) => [t.key, t]));

/**
 * Couleur d'une série qui n'en a pas choisi : stable (toujours la même pour
 * la même série) et variée d'une série à l'autre, pour qu'une étagère ne soit
 * pas uniforme. Rien n'est enregistré tant que l'utilisateur ne choisit pas.
 * Tirée parmi les douze couleurs d'origine : une série garde la couleur
 * automatique qu'elle avait avant l'arrivée des nouvelles couvertures.
 */
const AUTO = BINDER_THEMES.slice(0, 12);
export function autoThemeKey(series) {
  const seed = String(series?._id ?? series?.id ?? series?.setNumber ?? series?.name ?? '');
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AUTO[h % AUTO.length].key;
}

/**
 * La couverture du classeur n d'une série : la sienne, sinon une couleur qui
 * se distingue des classeurs voisins (cinq crans plus loin dans la liste).
 * Le classeur 1 porte la couleur de la série (`theme`).
 */
export function coverThemeKey(series, level = 1) {
  const base = series?.theme ?? autoThemeKey(series);
  if (level <= 1) return base;
  const chosen = (series?.covers?.[level] ?? series?.covers?.[String(level)])?.theme;
  if (chosen && BY_KEY[chosen]) return chosen;
  const i = Math.max(0, AUTO.findIndex((t) => t.key === base));
  return AUTO[(i + (level - 1) * 5) % AUTO.length].key;
}

/** La couleur retenue pour une série : la sienne, sinon l'automatique. */
export function binderTheme(series, level = 1) {
  return BY_KEY[coverThemeKey(series, level)] ?? BY_KEY[autoThemeKey(series)];
}

export function themeByKey(key) {
  return BY_KEY[key] ?? null;
}

/** Le titre d'un classeur quand on ne lui en donne pas : le nom du niveau, sinon le surnom, sinon la série. */
export function defaultCoverTitle(series, level = 1) {
  const labels = series?.runLabels ?? {};
  return labels[level] || labels[String(level)] || (level === 1 ? series?.alias : null) || series?.name || '';
}

/** Tout ce qu'il faut pour dessiner la couverture du classeur n. */
export function coverOf(series, level = 1) {
  const c = series?.covers?.[level] ?? series?.covers?.[String(level)] ?? {};
  return {
    level,
    theme: binderTheme(series, level),
    layout: COVER_LAYOUTS.some((l) => l.key === c.layout) ? c.layout : 'classique',
    title: c.title || defaultCoverTitle(series, level),
    show: new Set(c.show ?? DEFAULT_SHOW),
  };
}
