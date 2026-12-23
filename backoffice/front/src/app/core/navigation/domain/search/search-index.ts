/**
 * L'index de la recherche, construit une fois à partir du catalogue.
 */
import type { NavEntry, NavSection } from '../nav-types';
import { foldKeepLength, words } from './search-text';

export interface Field { words: string[]; text: string; weight: number }

export interface IndexedEntry {
  entry: NavEntry;
  fields: { label: Field; tags: Field; parent: Field; section: Field; description: Field };
}

export interface NavIndex {
  entries: IndexedEntry[];
  /** Vocabulaire de l'autocomplétion : mot replié → forme affichée et fréquence. */
  vocabulary: Map<string, { display: string; count: number }>;
  sections: { id: string; label: string; folded: string }[];
}

const field = (text: string, weight: number): Field => ({ words: words(text), text: foldKeepLength(text).replace(/\s+/g, ' ').trim(), weight });

/** Construit l'index (une fois). */
export function buildIndex(entries: NavEntry[], sections: Pick<NavSection, 'id' | 'label'>[]): NavIndex {
  const vocabulary = new Map<string, { display: string; count: number }>();
  const learn = (text: string) => {
    for (const raw of text.split(/[\s,;:/()«»"'’.!?]+/)) {
      const w = raw.trim();
      const folded = foldKeepLength(w).trim();
      if (folded.length < 3 || /\s/.test(folded)) continue;
      const known = vocabulary.get(folded);
      if (known) known.count++;
      else vocabulary.set(folded, { display: w.toLowerCase(), count: 1 });
    }
  };
  const indexed = entries.map((entry) => {
    learn(entry.label);
    for (const tag of entry.tags) learn(tag);
    return {
      entry,
      fields: {
        label: field(entry.label, 10),
        tags: field(entry.tags.join(' '), 7),
        parent: field(entry.parentLabel ?? '', 4),
        section: field(entry.sectionLabel, 3),
        description: field(entry.description, 2),
      },
    };
  });
  for (const s of sections) learn(s.label);
  return {
    entries: indexed,
    vocabulary,
    sections: sections.map((s) => ({ id: s.id, label: s.label, folded: foldKeepLength(s.label).replace(/\s+/g, ' ').trim() })),
  };
}
