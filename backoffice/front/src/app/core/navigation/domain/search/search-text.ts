/**
 * Comparer des mots sans accents, sans casse et à une faute de frappe près.
 */

/**
 * Une lettre repliée, de MÊME longueur (un caractère pour un caractère) : les
 * positions trouvées dans le texte replié valent dans le texte d'origine, ce
 * qui permet de surligner sans décalage.
 */
export function foldChar(c: string): string {
  const base = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const ch = base.charAt(0) || c.toLowerCase();
  if (c === 'œ' || c === 'Œ') return 'o';
  if (c === 'æ' || c === 'Æ') return 'a';
  if (c === 'ß') return 's';
  return /[a-z0-9]/.test(ch) ? ch : ' ';
}

/** Texte replié de même longueur (lettres non alphanumériques → espaces). */
export function foldKeepLength(text: string): string {
  let out = '';
  for (const c of text) out += foldChar(c).padEnd(c.length, ' ');
  return out;
}

/** Mots repliés d'un texte. */
export function words(text: string): string[] {
  return foldKeepLength(text).split(/\s+/).filter(Boolean);
}

/** Distance d'édition (insertion, suppression, substitution, inversion), bornée. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = new Array(b.length + 1).fill(0);
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2]! + 1);
      cur.push(v);
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev2[j] = prev[j]!;
    prev = cur;
  }
  return prev[b.length]!;
}

/** Fautes tolérées pour un mot cherché : aucune sous 4 lettres, une jusqu'à 6, deux au-delà. */
export const typoBudget = (token: string): number => (token.length < 4 ? 0 : token.length < 7 ? 1 : 2);
