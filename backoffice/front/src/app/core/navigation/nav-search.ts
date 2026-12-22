/* =============================================================================
 * NAVIGATION · nav-search.ts — Recherche instantanée dans le catalogue (PUR).
 * -----------------------------------------------------------------------------
 * Tout se passe dans le navigateur, sans appel à l'API : l'index est construit
 * UNE fois depuis `navigation.catalog.json`, chaque frappe ne fait que le lire.
 *
 *   • texte REPLIÉ : accents, majuscules et ponctuation ignorés
 *     (« defi », « Défi », « DÉFI » se valent) ;
 *   • chaque mot de la recherche doit se retrouver quelque part (ET) : libellé,
 *     mots-clés, description, rubrique, entrée parente ; un mot du libellé pèse
 *     plus lourd qu'un mot-clé, lui-même plus lourd que la description ;
 *   • début de mot, mot entier, morceau de mot, et FAUTES DE FRAPPE tolérées
 *     (une lettre de trop, en moins, changée ou inversée ; deux pour un mot long) ;
 *   • les sous-rubriques CACHÉES dans les pages (onglets, vues, « créer ») sont
 *     trouvées comme les autres, avec leur chemin « Rubrique › Entrée » ;
 *   • RECHERCHE DANS UNE RUBRIQUE : `@catalogue carte`, `rubrique:joueurs vip`,
 *     ou le filtre `sectionId` ;
 *   • AUTOCOMPLÉTION du mot en cours (`complete`), et les morceaux à SURLIGNER
 *     dans le libellé (`highlight`).
 *
 * Testé par `backoffice/front/test/navigation.test.ts`.
 * ========================================================================== */
import type { NavEntry, NavSection } from './nav-model';

/* ── Texte replié ───────────────────────────────────────────────────────── */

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

/* ── Index ──────────────────────────────────────────────────────────────── */

interface Field { words: string[]; text: string; weight: number }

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

/* ── Requête ────────────────────────────────────────────────────────────── */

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

/* ── Score ──────────────────────────────────────────────────────────────── */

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

function qualityCache(index: NavIndex, token: string, isLast: boolean): Map<string, number> {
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
function tokenScore(token: string, f: Field, isLast: boolean, cache: Map<string, number>): number {
  let best = 0;
  const budget = typoBudget(token);
  for (const w of f.words) {
    let q = cache.get(w);
    if (q === undefined) { q = wordQuality(token, w, isLast, budget); cache.set(w, q); }
    if (q > 0) best = Math.max(best, f.weight * q);
  }
  return best;
}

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

/**
 * Morceaux d'un libellé à surligner pour des mots cherchés (début de mot,
 * sinon morceau de mot), fusionnés et triés.
 */
export function highlight(label: string, tokens: string[]): [number, number][] {
  const folded = foldKeepLength(label);
  const ranges: [number, number][] = [];
  for (const token of tokens) {
    if (!token) continue;
    let at = -1;
    const re = new RegExp(`(^|\\s)${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
    const m = re.exec(folded);
    if (m) at = m.index + m[1]!.length;
    else if (token.length >= 3) at = folded.indexOf(token);
    if (at >= 0) ranges.push([at, at + token.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  return merged;
}

/** Découpe un libellé en morceaux { texte, surligné } (pour l'affichage). */
export function splitHighlight(label: string, ranges: [number, number][]): { text: string; on: boolean }[] {
  const out: { text: string; on: boolean }[] = [];
  let pos = 0;
  for (const [start, end] of ranges) {
    if (start > pos) out.push({ text: label.slice(pos, start), on: false });
    out.push({ text: label.slice(start, end), on: true });
    pos = end;
  }
  if (pos < label.length) out.push({ text: label.slice(pos), on: false });
  return out;
}

/* ── Autocomplétion ─────────────────────────────────────────────────────── */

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
