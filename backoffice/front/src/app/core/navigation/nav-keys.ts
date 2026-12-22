/* =============================================================================
 * NAVIGATION · nav-keys.ts — Raccourcis clavier globaux (PUR).
 * -----------------------------------------------------------------------------
 * Le point UNIQUE qui décide ce qu'une touche fait hors d'une page :
 *
 *   • `isTypingTarget` : champ de saisie, zone de texte, élément éditable,
 *     éditeur de code (CodeMirror `.cm-editor`) — aucun raccourci à une touche
 *     n'y est jamais déclenché ;
 *   • `isInModal` : une boîte de dialogue modale garde le clavier pour elle ;
 *   • `globalKeyAction` : Ctrl/⌘ K, « / », « ? », « [ », Alt+R, Alt+N, « S » ;
 *   • `sequenceStep` : les séquences « G puis lettre » (page du catalogue) et
 *     « G puis chiffre » (n-ième favori), fenêtre de 1 000 ms après « G ».
 *
 * Aucun raccourci ne détourne celui du navigateur (Ctrl+D, Alt+chiffre,
 * Alt+F/E/S de Firefox…) ni une touche déjà traitée par la page
 * (`defaultPrevented`). Testé par `backoffice/front/test/navigation.test.ts`.
 * ========================================================================== */

/** Élément vu par les décisions (sous-ensemble de `HTMLElement`, pour les tests). */
export interface KeyTarget {
  tagName?: string;
  type?: string;
  isContentEditable?: boolean;
  closest?: (selector: string) => unknown;
}

/** Types de `<input>` où une lettre n'est PAS une saisie de texte. */
const NON_TEXT_INPUTS = new Set(['button', 'checkbox', 'radio', 'range', 'color', 'submit', 'reset', 'file', 'image']);

/** Vrai si une frappe sur `el` est une saisie (champ, zone de texte, éditable, éditeur de code). */
export function isTypingTarget(el: KeyTarget | null | undefined): boolean {
  if (!el) return false;
  const tag = (el.tagName ?? '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return !NON_TEXT_INPUTS.has((el.type ?? 'text').toLowerCase());
  if (el.isContentEditable) return true;
  return !!el.closest?.('.cm-editor, [contenteditable=""], [contenteditable="true"]');
}

/** Vrai si `el` est dans une boîte de dialogue MODALE (popups du BO, aide, gestion des favoris). */
export function isInModal(el: KeyTarget | null | undefined): boolean {
  return !!el?.closest?.('[aria-modal="true"]');
}

export interface KeyEventLike {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
}

export type GlobalKeyAction = 'search' | 'help' | 'rail' | 'mega' | 'create' | 'favorite';

/**
 * Action d'une touche hors des séquences « G… ». `typing` : la cible est une
 * saisie ; `modal` : une boîte modale a le focus ; `defaultPrevented` : la
 * page a déjà traité la touche. Ctrl/⌘ K marche même depuis un champ.
 */
export function globalKeyAction(ev: KeyEventLike, ctx: { typing: boolean; modal: boolean; defaultPrevented: boolean }): GlobalKeyAction | null {
  if (ctx.defaultPrevented) return null;
  const mod = !!(ev.ctrlKey || ev.metaKey);
  const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (mod && !ev.altKey && !ev.shiftKey && key === 'k') return ctx.modal ? null : 'search';
  if (ctx.typing || ctx.modal || mod) return null;
  if (ev.altKey) {
    // Alt+lettre : `code` (la touche physique) — sous macOS, Alt+R produit « ® ».
    const letter = ev.code?.startsWith('Key') ? ev.code.slice(3).toLowerCase() : key;
    if (ev.shiftKey) return null;
    if (letter === 'r') return 'mega';
    if (letter === 'n') return 'create';
    return null;
  }
  if (key === '/') return 'search';
  if (key === '?') return 'help';
  if (key === '[') return 'rail';
  if (key === 's' && !ev.shiftKey) return 'favorite';
  return null;
}

/* ── Séquences « G puis… » ──────────────────────────────────────────────── */

export interface SequenceState { pending: boolean; at: number }
export type SequenceHit = { type: 'entry'; id: string } | { type: 'favorite'; n: number };

/** Fenêtre après « G » pour taper la seconde touche. */
export const SEQUENCE_WINDOW_MS = 1000;
export const IDLE_SEQUENCE: SequenceState = Object.freeze({ pending: false, at: 0 });

/**
 * Une touche dans la séquence. `map` : « g x » → identifiant (catalogue).
 * « g » arme la séquence ; une lettre ou un chiffre dans la fenêtre la
 * résout ; toute autre touche (ou un délai dépassé) la désarme.
 */
export function sequenceStep(
  state: SequenceState, key: string, now: number, map: ReadonlyMap<string, { id: string } | string>,
): { state: SequenceState; hit: SequenceHit | null } {
  const k = key.length === 1 ? key.toLowerCase() : key;
  const live = state.pending && now - state.at <= SEQUENCE_WINDOW_MS;
  if (live) {
    if (/^[1-9]$/.test(k)) return { state: IDLE_SEQUENCE, hit: { type: 'favorite', n: Number(k) } };
    const target = map.get(`g ${k}`);
    if (target) return { state: IDLE_SEQUENCE, hit: { type: 'entry', id: typeof target === 'string' ? target : target.id } };
    if (k !== 'g') return { state: IDLE_SEQUENCE, hit: null };
  }
  if (k === 'g') return { state: { pending: true, at: now }, hit: null };
  return { state: IDLE_SEQUENCE, hit: null };
}

/* ── Menus (role="menu") ────────────────────────────────────────────────── */

/** Élément suivant d'un menu au clavier (↑ ↓ Début Fin, en boucle). `null` : touche sans effet. */
export function menuStep(count: number, current: number, key: string): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowDown': return current < 0 ? 0 : (current + 1) % count;
    case 'ArrowUp': return current < 0 ? count - 1 : (current - 1 + count) % count;
    case 'Home': return 0;
    case 'End': return count - 1;
    default: return null;
  }
}
