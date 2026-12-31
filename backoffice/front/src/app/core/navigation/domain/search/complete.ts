/**
 * Proposer la fin du mot, et d'autres mots.
 */
import type { NavIndex } from './search-index';
import { foldKeepLength } from './search-text';

export interface Completion {
  /** Mot proposé (forme affichée). */
  word: string;
  /** Texte complet de la recherche une fois le mot accepté (Tab). */
  accept: string;
}

/**
 * Mots du vocabulaire qui complètent le mot en cours (au moins 2 lettres),
 * les plus fréquents d'abord. `ghost` = la fin du premier, à afficher en grisé.
 */
export function complete(raw: string, index: NavIndex, limit = 5): { suggestions: Completion[]; ghost: string } {
  if (/\s$/.test(raw) || !raw.trim()) return { suggestions: [], ghost: '' };
  const parts = raw.split(/(\s+)/);
  const last = parts[parts.length - 1] ?? '';
  if (/^(?:@|rubrique:|section:)/i.test(last)) {
    // Compléter un nom de rubrique.
    const prefix = /^(@|rubrique:|section:)/i.exec(last)![1]!;
    const w = foldKeepLength(last.slice(prefix.length)).trim();
    const sections = index.sections.filter((s) => !w || s.id.startsWith(w) || s.folded.split(' ').some((p) => p.startsWith(w)));
    const suggestions = sections.slice(0, limit).map((s) => ({ word: `${prefix}${s.id}`, accept: [...parts.slice(0, -1), `${prefix}${s.id} `].join('') }));
    const first = suggestions[0];
    return { suggestions, ghost: first && first.word.toLowerCase().startsWith(last.toLowerCase()) ? first.word.slice(last.length) : '' };
  }
  const token = foldKeepLength(last).trim();
  if (token.length < 2) return { suggestions: [], ghost: '' };
  const found = [...index.vocabulary.entries()]
    .filter(([w]) => w.startsWith(token) && w !== token)
    .sort((a, b) => b[1].count - a[1].count || a[0].length - b[0].length || a[0].localeCompare(b[0]))
    .slice(0, limit);
  const suggestions = found.map(([, v]) => ({ word: v.display, accept: [...parts.slice(0, -1), `${v.display} `].join('') }));
  const first = suggestions[0];
  // Fantôme seulement si la forme affichée prolonge exactement ce qui est tapé.
  const ghost = first && first.word.toLowerCase().startsWith(last.toLowerCase()) ? first.word.slice(last.length) : '';
  return { suggestions, ghost };
}
