/**
 * Combien un mot cherché ressemble à un mot de l'index.
 */
import type { Field, NavIndex } from './search-index';
import { editDistance, typoBudget } from './search-text';

/**
 * Qualité de la correspondance d'un mot cherché avec UN mot du texte (0 =
 * aucune) : mot entier, début de mot, morceau de mot, faute de frappe.
 */
function wordQuality(token: string, w: string, isLast: boolean, budget: number): number {
  if (w === token) return 1.6;
  if (w.startsWith(token)) return isLast ? 1.15 : 1;
  if (token.length >= 3 && w.includes(token)) return 0.6;
  if (budget > 0) {
    // Faute de frappe : sur le mot entier, ou sur son début (frappe en cours).
    const head = w.length > token.length ? w.slice(0, token.length) : null;
    const d = Math.min(
      lettersMissing(token, w) > budget ? budget + 1 : editDistance(token, w, budget),
      head && lettersMissing(token, head) <= budget ? editDistance(token, head, budget) : budget + 1,
    );
    if (d <= budget) return d === 1 ? 0.5 : 0.35;
  }
  return 0;
}

/**
 * Lettres du mot cherché absentes du mot du texte (en tenant compte des
 * répétitions) : une borne BASSE de la distance d'édition (une opération en
 * comble au plus une), qui évite le calcul complet pour la plupart des mots.
 */
function lettersMissing(token: string, w: string): number {
  const counts = new Map<string, number>();
  for (const c of w) counts.set(c, (counts.get(c) ?? 0) + 1);
  let missing = 0;
  for (const c of token) {
    const n = counts.get(c) ?? 0;
    if (n > 0) counts.set(c, n - 1); else missing++;
  }
  return missing;
}

/**
 * Qualités déjà calculées, par index (immuable) puis par mot cherché : le même
 * mot revient d'une frappe à l'autre et d'une entrée à l'autre. Borné.
 */
const QUALITY_MEMO = new WeakMap<NavIndex, Map<string, Map<string, number>>>();
const QUALITY_MEMO_MAX = 400;

export function qualityCache(index: NavIndex, token: string, isLast: boolean): Map<string, number> {
  let byToken = QUALITY_MEMO.get(index);
  if (!byToken) { byToken = new Map(); QUALITY_MEMO.set(index, byToken); }
  const key = `${isLast ? 1 : 0}${token}`;
  let cache = byToken.get(key);
  if (!cache) {
    if (byToken.size >= QUALITY_MEMO_MAX) byToken.delete(byToken.keys().next().value!);
    cache = new Map();
    byToken.set(key, cache);
  }
  return cache;
}

/**
 * Meilleur score d'un mot cherché dans un champ (0 = absent). `cache` :
 * qualité déjà calculée par mot du texte, pour ce mot cherché (
 * 1 000 recherches < 300 ms).
 */
export function tokenScore(token: string, f: Field, isLast: boolean, cache: Map<string, number>): number {
  let best = 0;
  const budget = typoBudget(token);
  for (const w of f.words) {
    let q = cache.get(w);
    if (q === undefined) { q = wordQuality(token, w, isLast, budget); cache.set(w, q); }
    if (q > 0) best = Math.max(best, f.weight * q);
  }
  return best;
}
