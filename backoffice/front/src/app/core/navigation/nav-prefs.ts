/* =============================================================================
 * NAVIGATION · nav-prefs.ts — Préférences et favoris de la navigation (PUR).
 * -----------------------------------------------------------------------------
 * Toutes les DÉCISIONS de la navigation qui dépendent des préférences
 * de l'admin, sans Angular ni stockage (le service lit et écrit `localStorage`,
 * ce module ne fait que trancher) :
 *
 *   • préférences (`sanitizePrefs`, `migratePrefs`) : toute valeur inconnue
 *     revient au défaut — un stockage abîmé ne casse jamais le menu ;
 *   • favoris ORDONNÉS (`sanitizeFavorites`, `toggleFavorite`, `moveFavorite`,
 *     `removeFavorite`, `insertFavorite`, `favoriteAt`) : 24 au plus ;
 *   • DÉBORDEMENT de la barre de favoris (`favoritesOverflow`) : ce qui ne tient
 *     pas passe dans « +N », jamais de puce coupée ;
 *   • ACCORDÉON du menu (`isSectionOpen`, `toggleSectionState`,
 *     `isFavoritesGroupOpen`) : mode « focalisé » (seule la rubrique en cours et
 *     celles ouvertes à la main) ou « tout déplié ».
 *
 * Testé par `backoffice/front/test/navigation.test.ts`.
 * ========================================================================== */

export type SectionMode = 'focus' | 'all';
export type Density = 'comfortable' | 'compact';
export type HomePlan = 'detailed' | 'compact';

export interface NavPrefs {
  v: 1;
  /** `focus` : seule la rubrique en cours (et celles ouvertes à la main) ; `all` : tout déplié. */
  sectionMode: SectionMode;
  density: Density;
  /** Rangée 2 de l'en-tête (barre de favoris) visible. */
  favBar: boolean;
  /** Plan de l'Accueil : détaillé (descriptions, onglets) ou compact. */
  homePlan: HomePlan;
}

export const DEFAULT_PREFS: Readonly<NavPrefs> = Object.freeze({ v: 1, sectionMode: 'focus', density: 'comfortable', favBar: true, homePlan: 'detailed' });

/** Favoris retenus au plus (barre, menu, Accueil). */
export const FAVORITES_MAX = 24;

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

/** Préférences lues du stockage : chaque champ inconnu ou mal typé revient au défaut. */
export function sanitizePrefs(raw: unknown): NavPrefs {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    v: 1,
    sectionMode: oneOf(r['sectionMode'], ['focus', 'all'] as const, DEFAULT_PREFS.sectionMode),
    density: oneOf(r['density'], ['comfortable', 'compact'] as const, DEFAULT_PREFS.density),
    favBar: typeof r['favBar'] === 'boolean' ? r['favBar'] : DEFAULT_PREFS.favBar,
    homePlan: oneOf(r['homePlan'], ['detailed', 'compact'] as const, DEFAULT_PREFS.homePlan),
  };
}

/**
 * Préférences au premier passage : un admin qui avait REPLIÉ des
 * rubriques (`kb.bo.nav.folded` non vide) avait personnalisé son menu —
 * il garde le mode « tout déplié ». Sans préférences ni repli : défauts.
 */
export function migratePrefs(raw: unknown, folded: readonly string[]): NavPrefs {
  if (raw && typeof raw === 'object') return sanitizePrefs(raw);
  const prefs = sanitizePrefs(null);
  return folded.length ? { ...prefs, sectionMode: 'all' } : prefs;
}

/* ── Favoris ────────────────────────────────────────────────────────────── */

/** Favoris lus du stockage : chaînes connues seulement, sans doublon, `max` au plus, ordre conservé. */
export function sanitizeFavorites(raw: unknown, knownIds: Iterable<string>, max = FAVORITES_MAX): string[] {
  if (!Array.isArray(raw)) return [];
  const known = knownIds instanceof Set ? (knownIds as Set<string>) : new Set(knownIds);
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string' || !known.has(id) || out.includes(id)) continue;
    out.push(id);
    if (out.length >= max) break;
  }
  return out;
}

/** Ajoute à la fin, ou retire. Liste pleine : l'ajout est refusé (liste inchangée). */
export function toggleFavorite(list: readonly string[], id: string, max = FAVORITES_MAX): string[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  if (list.length >= max) return [...list];
  return [...list, id];
}

/** Déplace `id` à la position `toIndex` (bornée). Identifiant inconnu : liste inchangée. */
export function moveFavorite(list: readonly string[], id: string, toIndex: number): string[] {
  const from = list.indexOf(id);
  if (from < 0) return [...list];
  const rest = list.filter((x) => x !== id);
  const to = Math.max(0, Math.min(rest.length, Math.trunc(toIndex)));
  rest.splice(to, 0, id);
  return rest;
}

/** Retire `id` et rend sa position (pour « Annuler »). */
export function removeFavorite(list: readonly string[], id: string): { list: string[]; index: number } {
  const index = list.indexOf(id);
  return { list: list.filter((x) => x !== id), index };
}

/** Remet `id` à la position `index` (annulation d'un retrait). Déjà présent : liste inchangée. */
export function insertFavorite(list: readonly string[], id: string, index: number, max = FAVORITES_MAX): string[] {
  if (list.includes(id) || list.length >= max) return [...list];
  const out = [...list];
  out.splice(Math.max(0, Math.min(out.length, index)), 0, id);
  return out;
}

/** n-ième favori (1 = premier, raccourci `G 1`), `null` s'il n'existe pas. */
export function favoriteAt(list: readonly string[], n: number): string | null {
  return Number.isInteger(n) && n >= 1 && n <= list.length ? list[n - 1]! : null;
}

/**
 * Nombre de puces qui tiennent dans la barre. `widths` : largeur de chaque
 * puce, `available` : largeur de la zone, `moreWidth` : bouton « +N »,
 * `gap` : écart entre deux éléments. Si tout tient, pas de bouton « +N ».
 */
export function favoritesOverflow(widths: readonly number[], available: number, moreWidth: number, gap: number): { visible: number } {
  const total = widths.reduce((sum, w, i) => sum + w + (i ? gap : 0), 0);
  if (total <= available) return { visible: widths.length };
  let used = moreWidth;
  let visible = 0;
  for (const w of widths) {
    const next = used + w + gap;
    if (next > available) break;
    used = next;
    visible++;
  }
  return { visible };
}

/* ── Accordéon du menu ──────────────────────────────────────────────────── */

export interface SectionState {
  mode: SectionMode;
  /** Rubriques ouvertes à la main (mode `focus`). */
  opened: readonly string[];
  /** Rubriques repliées à la main (mode `all`). */
  folded: readonly string[];
  /** Rubrique de la page en cours (ouverte d'office), `null` hors catalogue. */
  activeSectionId: string | null;
  /**
   * L'admin a replié la rubrique EN COURS pendant cette visite de page
   * (avant : impossible, la flèche ne faisait rien). Effacé à la navigation suivante.
   */
  activeClosed?: boolean;
}

/** Une rubrique est-elle dépliée ? La rubrique de la page en cours l'est d'office, sauf si l'admin vient de la replier. */
export function isSectionOpen(sectionId: string, state: SectionState): boolean {
  if (state.activeSectionId === sectionId) return !state.activeClosed;
  return state.mode === 'focus' ? state.opened.includes(sectionId) : !state.folded.includes(sectionId);
}

/**
 * Bascule une rubrique (listes retenues). La rubrique EN COURS ne touche pas aux listes :
 * elle se replie / se déplie pour la visite de page en cours seulement (`activeClosed`,
 * tenu par le service) — à la navigation suivante, elle se rouvre pour montrer où l'on est.
 */
export function toggleSectionState(sectionId: string, state: SectionState): { opened: string[]; folded: string[] } {
  const opened = [...state.opened];
  const folded = [...state.folded];
  if (state.activeSectionId === sectionId) return { opened, folded };
  const toggle = (list: string[]) => (list.includes(sectionId) ? list.filter((x) => x !== sectionId) : [...list, sectionId]);
  return state.mode === 'focus' ? { opened: toggle(opened), folded } : { opened, folded: toggle(folded) };
}

/**
 * Le groupe « Mes favoris » du menu : replié par défaut tant que la barre de
 * favoris est visible (pas de doublon à l'écran), déplié sinon — sauf choix
 * contraire de l'admin.
 */
export function isFavoritesGroupOpen(groupId: string, favBar: boolean, opened: readonly string[], folded: readonly string[]): boolean {
  return favBar ? opened.includes(groupId) : !folded.includes(groupId);
}
