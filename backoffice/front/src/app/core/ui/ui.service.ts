/* =============================================================================
 * SERVICES · ui.service.ts — Thème + état de la sidebar, persistés en local.
 * -----------------------------------------------------------------------------
 * Un seul service pour deux préférences 100 % client :
 *
 *   • `theme` : 'kibotos' (défaut, or/nuit) · 'dark' · 'light' · 'mac' · 'ubuntu'
 *     → posé sur `<html data-theme="…">` ; les palettes vivent en CSS
 *       (styles.scss) — ce service ne connaît QUE les noms.
 *
 *   • `sidebarCollapsed` : boolean → posé sur `<html data-sidebar="collapsed|expanded">`
 *     → la sidebar écoute son propre état pour l'aria-expanded ; les largeurs
 *       et l'affichage des libellés sont dans le CSS via l'attribut racine
 *       (source unique de vérité, aucune classe conditionnelle à maintenir).
 *
 * Les changements sont émis via signaux (Angular natif) pour éviter la
 * dépendance à zone.js dans les composants qui n'en ont pas besoin.
 *
 * Navigation v2 : `sidebarCollapsed` = menu en RAIL (une tuile par
 * rubrique) ; en plus de `data-sidebar`, `<html>` porte `data-nav-layout`
 * (`full` | `rail`), `data-density` (`comfortable` | `compact`) et
 * `data-fav-bar` (`on` | `off`, barre de favoris de l'en-tête). Densité et
 * barre sont des préférences de la navigation (`NavigationService`, clé
 * `kb.bo.nav.prefs`) que ce service se contente d'appliquer. `narrow` (< 1 024 px :
 * menu en tiroir) et `tiny` (< 760 px : recherche en feuille plein écran)
 * suivent la largeur de la fenêtre.
 * ========================================================================== */
import { Injectable, signal, type WritableSignal } from '@angular/core';
import type { Density } from '../navigation/domain/nav-prefs';

export type ThemeId = 'kibotos' | 'dark' | 'light' | 'mac' | 'ubuntu';

export interface ThemeDef {
  id: ThemeId;
  label: string;
  hint: string;
  swatch: { bg: string; primary: string };
}

/** Catalogue des thèmes disponibles — l'ordre est celui affiché dans le menu. */
export const THEMES: ThemeDef[] = [
  { id: 'kibotos',  label: 'Kibôtos',  hint: 'Bleu nuit & or (défaut)', swatch: { bg: '#08101f', primary: '#e6c46a' } },
  { id: 'dark',   label: 'Sombre', hint: 'Gris profond, accent bleu', swatch: { bg: '#111214', primary: '#4f8cff' } },
  { id: 'light',  label: 'Clair',  hint: 'Fond blanc, accent Kibôtos',  swatch: { bg: '#f6f8fb', primary: '#b48a2c' } },
  { id: 'mac',    label: 'macOS',  hint: 'Chrome clair, accent bleu Apple', swatch: { bg: '#ececee', primary: '#0071e3' } },
  { id: 'ubuntu', label: 'Ubuntu', hint: 'Aubergine, accent orange', swatch: { bg: '#2c001e', primary: '#e95420' } },
];

const THEME_KEY  = 'kb.bo.theme';
const SIDEBAR_KEY = 'kb.bo.sidebar';

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return (v && (allowed as readonly string[]).includes(v)) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

@Injectable({ providedIn: 'root' })
export class UiService {
  readonly theme = signal<ThemeId>(
    readStored<ThemeId>(THEME_KEY, THEMES.map(t => t.id) as ThemeId[], 'kibotos'),
  );
  readonly sidebarCollapsed = signal<boolean>(
    readStored<'0' | '1'>(SIDEBAR_KEY, ['0', '1'], '0') === '1',
  );

  readonly density = signal<Density>('comfortable');
  readonly favBar = signal(true);
  /** < 1 024 px : le menu devient un tiroir (☰). */
  readonly narrow = signal(false);
  /** < 760 px : la recherche de l'en-tête devient une loupe (feuille plein écran). */
  readonly tiny = signal(false);

  constructor() {
    this.applyToHtml();
    this.watchWidth('(max-width: 1023.98px)', this.narrow);
    this.watchWidth('(max-width: 759.98px)', this.tiny);
  }

  setDensity(density: Density) {
    this.density.set(density);
    this.applyToHtml();
  }

  setFavBar(visible: boolean) {
    this.favBar.set(visible);
    this.applyToHtml();
  }

  private watchWidth(query: string, target: WritableSignal<boolean>) {
    try {
      const mq = window.matchMedia(query);
      target.set(mq.matches);
      mq.addEventListener('change', (e) => target.set(e.matches));
    } catch { /* environnement sans matchMedia : mise en page complète */ }
  }

  setTheme(id: ThemeId) {
    this.theme.set(id);
    try { localStorage.setItem(THEME_KEY, id); } catch { /* localStorage plein/désactivé — no-op */ }
    this.applyToHtml();
  }

  toggleSidebar() {
    const next = !this.sidebarCollapsed();
    this.sidebarCollapsed.set(next);
    try { localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0'); } catch { /* idem */ }
    this.applyToHtml();
  }

  /** Pose les attributs sur `<html>` — la CSS lit tout depuis là. */
  private applyToHtml() {
    const root = document.documentElement;
    root.setAttribute('data-theme', this.theme());
    root.setAttribute('data-sidebar', this.sidebarCollapsed() ? 'collapsed' : 'expanded');
    root.setAttribute('data-nav-layout', this.sidebarCollapsed() ? 'rail' : 'full');
    root.setAttribute('data-density', this.density());
    root.setAttribute('data-fav-bar', this.favBar() ? 'on' : 'off');
  }
}
