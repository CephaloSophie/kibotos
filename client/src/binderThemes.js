/*
 * Couleurs de catalogue : la couverture du classeur d'une série.
 *
 * La liste des clés doit rester identique à BINDER_THEMES dans
 * server/src/lib.js, qui refuse toute autre valeur.
 *
 * Chaque couverture est un dégradé `from` → `to`. `ink` écrit le nom :
 * contraste ≥ 4,5:1 sur les deux extrémités du dégradé. `accent` sert à la
 * jauge et au code de série : ≥ 3:1. Mesuré pour chaque couleur — en ajouter
 * une demande la même vérification.
 */
export const BINDER_THEMES = [
  { key: 'classique', label: 'Classique', from: '#4a3a22', to: '#1c160d', ink: '#fbf3e2', accent: '#f5b83d' },
  { key: 'ecarlate', label: 'Écarlate', from: '#c22a33', to: '#6a0f18', ink: '#ffffff', accent: '#ffd36b' },
  { key: 'ocean', label: 'Océan', from: '#1a63b8', to: '#0b2b5c', ink: '#ffffff', accent: '#8fdcff' },
  { key: 'foret', label: 'Forêt', from: '#24724a', to: '#0e3520', ink: '#ffffff', accent: '#b9ef8c' },
  { key: 'soleil', label: 'Soleil', from: '#f6c431', to: '#d98b0b', ink: '#2a1800', accent: '#5a3300' },
  { key: 'amethyste', label: 'Améthyste', from: '#7a3fbe', to: '#33135c', ink: '#ffffff', accent: '#f0c8ff' },
  { key: 'corail', label: 'Corail', from: '#c24129', to: '#8a2026', ink: '#ffffff', accent: '#ffe7b8' },
  { key: 'glace', label: 'Glace', from: '#cdeef7', to: '#82bfd8', ink: '#082c3b', accent: '#0b4a66' },
  { key: 'nuit', label: 'Nuit', from: '#252c50', to: '#090b18', ink: '#eef1ff', accent: '#a9b8ff' },
  { key: 'rose', label: 'Rose', from: '#c43a74', to: '#7c1248', ink: '#ffffff', accent: '#ffe0ee' },
  { key: 'ardoise', label: 'Ardoise', from: '#5a6372', to: '#262b33', ink: '#ffffff', accent: '#dfe6ef' },
  { key: 'cuivre', label: 'Cuivre', from: '#ad6230', to: '#57290f', ink: '#ffffff', accent: '#ffd8a6' },
];

const BY_KEY = Object.fromEntries(BINDER_THEMES.map((t) => [t.key, t]));

/**
 * Couleur d'une série qui n'en a pas choisi : stable (toujours la même pour
 * la même série) et variée d'une série à l'autre, pour qu'une étagère ne soit
 * pas uniforme. Rien n'est enregistré tant que l'utilisateur ne choisit pas.
 */
export function autoThemeKey(series) {
  const seed = String(series?._id ?? series?.setNumber ?? series?.name ?? '');
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return BINDER_THEMES[h % BINDER_THEMES.length].key;
}

/** La couleur retenue pour une série : la sienne, sinon l'automatique. */
export function binderTheme(series) {
  return BY_KEY[series?.theme] ?? BY_KEY[autoThemeKey(series)];
}

export function themeByKey(key) {
  return BY_KEY[key] ?? null;
}
