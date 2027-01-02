/* =============================================================================
 * ACCUEIL · home.component.ts — La page d'arrivée.
 * -----------------------------------------------------------------------------
 * La page d'arrivée CARTOGRAPHIE le back-office (le menu oriente, l'en-tête
 * accélère). Composée depuis `navigation.catalog.json`, sans liste en dur :
 *
 *   1. titre, date et compteurs CALCULÉS (`catalogStats`) ;
 *   2. RECHERCHE (champ 48 px, pastilles de rubrique sur une ligne) ;
 *   3. accès rapide : MES FAVORIS (badge G 1…9, réordonnables au glisser) —
 *      sans favori, 8 SUGGESTIONS qu'un clic ajoute — et REPRENDRE (6 pages
 *      récentes) ;
 *   4. CRÉER : les actions du catalogue en boutons compacts (`shortLabel`) ;
 *   5. PLAN du back-office en colonnes (Détaillé / Compact, retenu) : chaque
 *      rubrique, ses pages (☆, « + Créer », raccourci G x), onglets et vues ;
 *   6. ALLER PLUS VITE : les raccourcis clavier.
 * Ajouter une rubrique au catalogue l'ajoute ici, sans toucher à cette page.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavSearchComponent } from '../../../core/navigation/components/nav-search.component';
import { NavigationService } from '../../../core/navigation/services/navigation.service';
import { AuthService } from '../../../core/auth/auth.service';
import { menuChildren, itemActions } from '../../../core/navigation/domain/catalog';
import { sectionStats } from '../../../core/navigation/domain/catalog-stats';
import type { NavEntry, NavItem, NavSection } from '../../../core/navigation/domain/nav-types';
import { homeShortcuts, relativeTime } from '../../../core/navigation/domain/nav-views';
import { DragReorder } from '../../../core/navigation/services/drag-reorder';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, IconComponent, NavSearchComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  readonly nav = inject(NavigationService);
  private readonly auth = inject(AuthService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly today = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  readonly mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
  readonly name = computed(() => this.auth.staff()?.displayName ?? '');

  /** Favoris (G 1…9) ou, sans favori, les suggestions du catalogue. */
  readonly shortcuts = computed(() => homeShortcuts(this.nav.favoriteEntries(), this.nav.quickActions));
  readonly slot = signal<number | null>(null);

  readonly drag = new DragReorder({
    axis: 'grid',
    items: () => [...this.host.nativeElement.querySelectorAll<HTMLElement>('[data-testid="home-shortcuts"] .tilecard')],
    onSlot: (slot) => this.slot.set(slot),
    onDrop: (from, to) => {
      const id = this.nav.favorites()[from];
      if (id) this.nav.moveFavorite(id, to);
    },
  });

  private readonly statsBySection = new Map(this.nav.sections.map((s) => [s.id, sectionStats(s)]));

  counts(s: NavSection) { return this.statsBySection.get(s.id)!; }
  subs(item: NavItem) { return menuChildren(item); }

  actions(item: NavItem): NavEntry[] {
    return itemActions(item).map((c) => this.nav.entry(c.id)).filter((e): e is NavEntry => !!e);
  }

  shortcut(item: NavItem): string | null {
    const e = this.nav.entry(item.id);
    return e ? this.nav.shortcutOf(e) : null;
  }

  parentIcon(entry: NavEntry): string {
    return (entry.parentId && this.nav.entry(entry.parentId)?.icon) || entry.icon;
  }

  since(at: number): string { return relativeTime(at); }
}
