/*
 * La couverture d'une couleur libre : celle du vrai classeur, quand aucune des
 * vingt-quatre ne lui ressemble. L'encre et l'accent se déduisent de la couleur,
 * pour que le nom se lise toujours (≥ 4,5:1, grain compris ; accent ≥ 3:1).
 *
 * Ce fichier ne dépend de rien : l'application mobile l'embarque aussi (mobile/app/src/parties/regles.js).
 */
const channels = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, part) => a.map((v, i) => v * (1 - part) + b[i] * part);
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
/** Le grain du carton éclaircit la couverture de 4 %. */
const grained = (rgb) => mix(rgb, WHITE, 0.04);

/** `#c0392b`, et rien d'autre : une clé de couverture n'est pas une couleur libre. */
export const isFreeColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

/** Une encre lisible sur cette couleur : blanche, ou noire sur une couleur claire. */
export function inkOn(hex) {
  return contrast(WHITE, channels(hex)) >= contrast(BLACK, channels(hex)) ? '#ffffff' : '#000000';
}

export function freeCover(value) {
  const hex = value.toLowerCase();
  const color = channels(hex);
  const light = contrast(WHITE, grained(color)) < 4.53 && contrast(BLACK, color) >= 4.6;
  // Entre les deux, ni le blanc ni le noir ne se lisent assez : on fonce la couleur d'un rien.
  let base = color;
  while (!light && contrast(WHITE, grained(base)) < 4.53) base = mix(base, BLACK, 0.02);
  const ends = light ? [mix(base, WHITE, 0.24), base] : [base, mix(base, BLACK, 0.4)];
  const ink = light ? BLACK : WHITE;
  let tint = 0.4;
  let accent = mix(ink, base, tint);
  while (tint > 0 && ends.some((end) => Math.min(contrast(accent, end), contrast(accent, grained(end))) < 3.1)) {
    tint -= 0.05;
    accent = mix(ink, base, Math.max(0, tint));
  }
  return {
    key: hex, label: 'Ma couleur', from: toHex(ends[0]), to: toHex(ends[1]), ink: toHex(ink), accent: toHex(accent),
    ...(light ? { light: true } : {}),
  };
}
