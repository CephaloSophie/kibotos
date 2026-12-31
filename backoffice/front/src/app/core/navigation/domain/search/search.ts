import type { NavEntry } from '../nav-types';
import { highlight } from './highlight';
import type { NavIndex } from './search-index';
import { parseQuery } from './search-query';
import { qualityCache, tokenScore } from './search-score';

export interface SearchHit {
  entry: NavEntry;
  score: number;
  /** Morceaux du libellé à surligner : [début, fin[ dans `entry.label`. */
  highlight: [number, number][];
}

export interface SearchOptions {
  /** Limiter à une rubrique (en plus d'un éventuel `@rubrique` dans le texte). */
  sectionId?: string | null;
  /** Entrées récemment ouvertes : petit bonus (on retrouve vite ce qu'on fréquente). */
  recentIds?: string[];
  /** Entrées épinglées : petit bonus. */
  pinnedIds?: string[];
  limit?: number;
}

/** Ordre alphabétique français (un seul comparateur : `localeCompare(…, 'fr')` en recréait un à chaque appel). */
const COLLATOR = new Intl.Collator('fr');

/** Recherche : résultats triés du plus pertinent au moins pertinent. */
export function search(raw: string, index: NavIndex, opts: SearchOptions = {}): SearchHit[] {
  const parsed = parseQuery(raw, index);
  const sectionId = opts.sectionId ?? parsed.sectionId;
  const pool = sectionId ? index.entries.filter((e) => e.entry.sectionId === sectionId) : index.entries;
  if (parsed.tokens.length === 0) {
    // Rien de tapé (ou seulement « @rubrique ») : la rubrique dans l'ordre du catalogue.
    return sectionId ? pool.slice(0, opts.limit ?? 50).map((e) => ({ entry: e.entry, score: 0, highlight: [] })) : [];
  }
  const recent = new Map((opts.recentIds ?? []).map((id, i) => [id, i]));
  const pinned = new Set(opts.pinnedIds ?? []);
  const phrase = parsed.tokens.join(' ');
  const caches = parsed.tokens.map((token, i) => qualityCache(index, token, i === parsed.tokens.length - 1));
  const hits: SearchHit[] = [];
  for (const ie of pool) {
    let total = 0;
    let ok = true;
    parsed.tokens.forEach((token, i) => {
      if (!ok) return;
      const isLast = i === parsed.tokens.length - 1;
      const f = ie.fields;
      const c = caches[i]!;
      const s = Math.max(
        tokenScore(token, f.label, isLast, c), tokenScore(token, f.tags, isLast, c), tokenScore(token, f.parent, isLast, c),
        tokenScore(token, f.section, isLast, c), tokenScore(token, f.description, isLast, c),
      );
      if (s === 0) ok = false; else total += s;
    });
    if (!ok) continue;
    if (ie.fields.label.text.startsWith(phrase)) total += 8;
    else if (ie.fields.label.text.includes(phrase)) total += 4;
    if (parsed.tokens.length > 1 && ie.fields.tags.text.includes(phrase)) total += 4;
    if (ie.entry.kind === 'page') total += 1.5;
    if (recent.has(ie.entry.id)) total += 2 - Math.min(1.5, recent.get(ie.entry.id)! * 0.15);
    if (pinned.has(ie.entry.id)) total += 1.5;
    hits.push({ entry: ie.entry, score: Math.round(total * 100) / 100, highlight: highlight(ie.entry.label, parsed.tokens) });
  }
  hits.sort((a, b) => b.score - a.score || COLLATOR.compare(a.entry.label, b.entry.label));
  return hits.slice(0, opts.limit ?? 30);
}
