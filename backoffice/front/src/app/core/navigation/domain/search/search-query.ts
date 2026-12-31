/**
 * Lire ce qui est tapé : les mots, et la rubrique visée par `@rubrique`.
 */
import type { NavIndex } from './search-index';
import { foldKeepLength, words } from './search-text';

export interface ParsedQuery {
  tokens: string[];
  /** Rubrique visée par `@…` ou `rubrique:…` (identifiant), sinon `null`. */
  sectionId: string | null;
  /** Mot en cours de frappe (dernier mot, sans espace après), pour l'autocomplétion. */
  partial: string;
}

/** Rubrique désignée par un mot (`compet`, `joueurs`, `éco`…) : début d'un mot de son libellé ou de son identifiant. */
export function matchSection(word: string, index: NavIndex): string | null {
  const w = foldKeepLength(word).trim();
  if (!w) return null;
  const hit = index.sections.find((s) => s.id.startsWith(w) || s.folded.split(' ').some((part) => part.startsWith(w)));
  return hit?.id ?? null;
}

export function parseQuery(raw: string, index: NavIndex): ParsedQuery {
  let sectionId: string | null = null;
  const rest: string[] = [];
  for (const part of raw.trim().split(/\s+/).filter(Boolean)) {
    const scope = /^(?:@|rubrique:|section:)(.+)$/i.exec(part);
    if (scope && !sectionId) { sectionId = matchSection(scope[1]!, index); continue; }
    rest.push(part);
  }
  const tokens = rest.flatMap((p) => words(p));
  const partial = /\s$/.test(raw) ? '' : (tokens[tokens.length - 1] ?? '');
  return { tokens, sectionId, partial };
}
