/* =============================================================================
 * NAVIGATION · tree-keys.ts — Clavier de l'arbre du menu (PUR).
 * -----------------------------------------------------------------------------
 * Motif « Navigation Treeview » de l'APG WAI-ARIA, réduit à une
 * décision : à partir des lignes VISIBLES à plat (dans l'ordre d'affichage) et
 * de la ligne qui a le focus, que fait une touche ?
 *
 *   ↑ ↓        ligne visible précédente / suivante (sans boucler)
 *   Début Fin  première / dernière ligne
 *   →          déplie une ligne repliée, puis descend au premier enfant
 *   ←          replie une ligne dépliée, puis remonte au parent
 *   Entrée     ouvre la ligne
 *
 * et la FRAPPE DIRECTE (`typeahead`) : taper « cap » amène sur la première
 * ligne, après celle en cours, dont le libellé commence par « cap » (accents et
 * majuscules ignorés). Testé par `backoffice/front/test/navigation.test.ts`.
 * ========================================================================== */
import { foldKeepLength } from './nav-search';

export interface TreeRow {
  /** Clé unique de la ligne dans l'arbre. */
  id: string;
  /** 1 = rubrique, 2 = page, 3 = onglet / vue. */
  level: number;
  /** La ligne a des enfants (dépliable). */
  expandable: boolean;
  expanded: boolean;
  parentId: string | null;
  label: string;
}

export interface TreeMove {
  /** Ligne qui doit recevoir le focus. */
  focusId: string;
  /** Ligne à déplier ou replier. */
  toggle?: string;
  /** Ligne à ouvrir (navigation). */
  open?: string;
}

/** Décision pour une touche ; `null` si la touche ne concerne pas l'arbre. */
export function nextTreeFocus(rows: readonly TreeRow[], currentId: string, key: string): TreeMove | null {
  if (rows.length === 0) return null;
  let i = rows.findIndex((r) => r.id === currentId);
  if (i < 0) i = 0;
  const row = rows[i]!;
  switch (key) {
    case 'ArrowDown': return { focusId: rows[Math.min(rows.length - 1, i + 1)]!.id };
    case 'ArrowUp': return { focusId: rows[Math.max(0, i - 1)]!.id };
    case 'Home': return { focusId: rows[0]!.id };
    case 'End': return { focusId: rows[rows.length - 1]!.id };
    case 'ArrowRight': {
      if (!row.expandable) return { focusId: row.id };
      if (!row.expanded) return { focusId: row.id, toggle: row.id };
      const child = rows[i + 1];
      return { focusId: child && child.parentId === row.id ? child.id : row.id };
    }
    case 'ArrowLeft': {
      if (row.expandable && row.expanded) return { focusId: row.id, toggle: row.id };
      return { focusId: row.parentId && rows.some((r) => r.id === row.parentId) ? row.parentId : row.id };
    }
    case 'Enter': return { focusId: row.id, open: row.id };
    default: return null;
  }
}

/**
 * Frappe directe : première ligne APRÈS `currentId` (en boucle) dont le libellé
 * replié commence par `buffer` ; la ligne en cours n'est reprise qu'en dernier.
 */
export function typeahead(rows: readonly TreeRow[], currentId: string, buffer: string): string | null {
  const needle = foldKeepLength(buffer).replace(/\s+/g, ' ').trim();
  if (!needle) return null;
  const start = Math.max(0, rows.findIndex((r) => r.id === currentId));
  const n = rows.length;
  // Une même lettre répétée (« c », « cc ») passe d'une ligne en « c » à la suivante.
  const repeat = needle.length > 1 && [...needle].every((c) => c === needle[0]);
  const target = repeat ? needle[0]! : needle;
  const from = buffer.length > 1 && !repeat ? 0 : 1;
  for (let k = from; k < n + from; k++) {
    const r = rows[(start + k) % n]!;
    if (foldKeepLength(r.label).replace(/\s+/g, ' ').trim().startsWith(target)) return r.id;
  }
  return null;
}
