/** Minuscules sans accents, pour chercher « ekaiser » et trouver « Ékaïser ». */
export function normalize(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Identifiant lisible d'une catégorie ou d'un compte : minuscules, chiffres, tirets. */
export const slugify = (s) => normalize(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Un nom dans un nom de fichier : comme `slugify`, sans rien couper. */
export const slugFor = (text) => normalize(text).replace(/[^a-z0-9]+/g, '-');
