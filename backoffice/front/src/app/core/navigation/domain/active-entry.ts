/**
 * L'entrée active d'une URL : la plus précise gagne (`/capacity/simulator` n'allume
 * pas « Capacité et limites »).
 */
import type { NavCatalog } from './nav-types';

/** Une URL découpée (chemin sans barre finale, paramètres de requête). */
export function parseUrl(url: string): { path: string; query: Record<string, string> } {
  const [rawPath = '/', rawQuery = ''] = url.split('#')[0]!.split('?');
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  const query: Record<string, string> = {};
  for (const pair of rawQuery.split('&')) {
    if (!pair) continue;
    const [k, v = ''] = pair.split('=');
    try { query[decodeURIComponent(k!)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch { /* paramètre illisible : ignoré */ }
  }
  return { path, query };
}

const startsWithPath = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/**
 * Entrée (ou sous-entrée) correspondant à une URL : la plus PRÉCISE gagne.
 * Une sous-entrée à paramètres ne s'allume que si tous ses paramètres sont
 * présents avec la même valeur. `null` si l'URL n'est pas au catalogue.
 */
export function activeEntryFor(url: string, catalog: NavCatalog): { itemId: string; childId: string | null; sectionId: string } | null {
  const { path, query } = parseUrl(url);
  let best: { itemId: string; childId: string | null; sectionId: string; score: number } | null = null;
  const consider = (score: number, itemId: string, childId: string | null, sectionId: string) => {
    if (!best || score > best.score) best = { itemId, childId, sectionId, score };
  };
  for (const section of catalog.sections) {
    for (const item of section.items) {
      const prefixes = [item.path, ...(item.aliases ?? [])];
      for (const prefix of prefixes) {
        const matches = item.exact ? path === prefix : startsWithPath(path, prefix);
        if (matches) consider(prefix.length * 10, item.id, null, section.id);
      }
      for (const child of item.children ?? []) {
        if (!startsWithPath(path, child.path)) continue;
        const q = child.query ?? {};
        const keys = Object.keys(q);
        if (!keys.every((k) => (query[k] ?? '') === q[k])) continue;
        // Plus de paramètres concordants ⇒ plus précis ; un chemin plus long aussi.
        consider(child.path.length * 10 + keys.length * 3 + 1, item.id, child.id, section.id);
      }
    }
  }
  if (!best) return null;
  const { itemId, childId, sectionId } = best;
  return { itemId, childId, sectionId };
}
