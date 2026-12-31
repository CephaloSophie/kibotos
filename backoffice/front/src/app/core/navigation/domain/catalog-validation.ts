/**
 * Le catalogue est-il juste ? Vérifié par un test contre les vraies routes et les
 * vraies icônes, et au démarrage par un simple filet.
 */
import { normalizeShortcut } from './catalog';
import type { NavCatalog } from './nav-types';

const ID = /^[a-z0-9][a-z0-9.-]*$/;

/** Bornes des libellés courts. */
export const SHORT_LABEL_MAX = { section: 14, entry: 16 } as const;

/** Au plus 3 actions « créer » sur une page (au-delà, un mini-menu ne suffit plus). */
export const MAX_ACTIONS_PER_ITEM = 3;

/** Identifiant réservé : le groupe « Mes favoris » du menu. */
export const FAVORITES_GROUP_ID = 'favorites';

const SHORTCUT = /^g [a-z]$/;
const PATH = /^\/[a-z0-9/-]*$/;
const COLOR = /^(#[0-9a-fA-F]{3,8}|var\(--[a-z0-9-]+\))$/;

/**
 * Problèmes d'un catalogue (vide = valide). `knownRoutes` (facultatif) :
 * motifs de routes de l'application (`users/:id`…) — chaque chemin du
 * catalogue doit en désigner une, pour qu'aucune entrée ne mène nulle part.
 * `knownIcons` (facultatif) : noms d'icônes disponibles.
 */
export function validateCatalog(catalog: NavCatalog, opts: { knownRoutes?: string[]; knownIcons?: string[] } = {}): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const seen = (id: string, where: string) => {
    if (!ID.test(id)) problems.push(`${where} : identifiant « ${id} » invalide (minuscules, chiffres, « . » et « - »)`);
    if (ids.has(id)) problems.push(`${where} : identifiant « ${id} » en double`);
    ids.add(id);
  };
  const route = (path: string, where: string) => {
    if (!PATH.test(path)) { problems.push(`${where} : chemin « ${path} » invalide`); return; }
    if (opts.knownRoutes && !routeExists(path, opts.knownRoutes)) problems.push(`${where} : aucune route pour « ${path} »`);
  };
  const icon = (name: string | undefined, where: string) => {
    if (name && opts.knownIcons && !opts.knownIcons.includes(name)) problems.push(`${where} : icône « ${name} » inconnue`);
  };
  const shortcuts = new Map<string, string>();
  const shortLabel = (value: string | undefined, max: number, where: string) => {
    if (value === undefined) return;
    if (!value.trim()) problems.push(`${where} : libellé court vide`);
    else if ([...value].length > max) problems.push(`${where} : libellé court « ${value} » trop long (${[...value].length} > ${max})`);
  };
  const shortcut = (value: string | undefined, where: string) => {
    if (value === undefined) return;
    const key = normalizeShortcut(value);
    if (/^g [1-9]$/.test(key)) problems.push(`${where} : raccourci « ${value} » réservé aux favoris (G 1…9)`);
    else if (key === 'g ?') problems.push(`${where} : raccourci « ${value} » interdit`);
    else if (!SHORTCUT.test(key)) problems.push(`${where} : raccourci « ${value} » invalide (attendu « g » + une lettre)`);
    else if (shortcuts.has(key)) problems.push(`${where} : raccourci « ${value} » en double (déjà ${shortcuts.get(key)})`);
    else shortcuts.set(key, where);
  };
  if (!Array.isArray(catalog.sections) || catalog.sections.length === 0) problems.push('aucune rubrique');
  const sectionIds = new Set<string>();
  for (const section of catalog.sections ?? []) {
    const where = `rubrique ${section.id}`;
    if (sectionIds.has(section.id)) problems.push(`${where} : en double`);
    sectionIds.add(section.id);
    if (section.id === FAVORITES_GROUP_ID) problems.push(`${where} : identifiant « ${FAVORITES_GROUP_ID} » réservé (groupe des favoris du menu)`);
    if (!section.label?.trim()) problems.push(`${where} : libellé vide`);
    shortLabel(section.shortLabel, SHORT_LABEL_MAX.section, where);
    if (section.color && !COLOR.test(section.color)) problems.push(`${where} : couleur « ${section.color} » invalide`);
    icon(section.icon, where);
    if (!section.items?.length) problems.push(`${where} : aucune entrée`);
    for (const item of section.items ?? []) {
      const w = `${where} › ${item.id}`;
      seen(item.id, w);
      if (!item.label?.trim()) problems.push(`${w} : libellé vide`);
      route(item.path, w);
      icon(item.icon, w);
      shortLabel(item.shortLabel, SHORT_LABEL_MAX.entry, w);
      shortcut(item.shortcut, w);
      const actions = (item.children ?? []).filter((c) => c.kind === 'action').length;
      if (actions > MAX_ACTIONS_PER_ITEM) problems.push(`${w} : ${actions} actions « créer » (au plus ${MAX_ACTIONS_PER_ITEM})`);
      for (const alias of item.aliases ?? []) if (!PATH.test(alias)) problems.push(`${w} : alias « ${alias} » invalide`);
      for (const child of item.children ?? []) {
        const wc = `${w} › ${child.id}`;
        seen(child.id, wc);
        if (!child.label?.trim()) problems.push(`${wc} : libellé vide`);
        route(child.path, wc);
        icon(child.icon, wc);
        shortLabel(child.shortLabel, SHORT_LABEL_MAX.entry, wc);
        shortcut(child.shortcut, wc);
        if (!child.id.startsWith(`${item.id}.`)) problems.push(`${wc} : l'identifiant doit commencer par « ${item.id}. »`);
      }
    }
  }
  for (const id of catalog.quickActions ?? []) if (!ids.has(id)) problems.push(`raccourci « ${id} » inconnu`);
  return problems;
}

/** Vrai si `path` désigne une route (`users/:id` accepte `/users/42`). */
export function routeExists(path: string, knownRoutes: string[]): boolean {
  const parts = path.replace(/^\//, '').split('/').filter(Boolean);
  return knownRoutes.some((pattern) => {
    const p = pattern.split('/').filter(Boolean);
    return p.length === parts.length && p.every((seg, i) => seg.startsWith(':') || seg === parts[i]);
  });
}
