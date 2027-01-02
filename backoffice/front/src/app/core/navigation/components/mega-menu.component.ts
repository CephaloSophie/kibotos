/* =============================================================================
 * NAVIGATION · mega-menu.component.ts — « Toutes les rubriques ».
 * -----------------------------------------------------------------------------
 * Panneau sous l'en-tête (motif DISCLOSURE : bouton `aria-expanded` /
 * `aria-controls`, panneau `role="dialog"` NON modal) ouvert par
 * « ⊞ Rubriques » (Alt+R) ou le segment rubrique du fil d'Ariane :
 *
 *   • compteurs calculés (`catalogStats`) ;
 *   • champ FILTRER (`F` y amène le focus) : même moteur que la recherche,
 *     plus strict (`filterSections`, pur et testé) ;
 *   • une COLONNE par rubrique : pages (☆ et + au survol), onglets et vues en
 *     ligne sous leur page ;
 *   • clavier : ↑ ↓ dans une colonne, ← → entre les colonnes, Échap ferme et
 *     rend le focus au bouton ;
 *   • ouvert depuis le fil d'Ariane : la colonne de la rubrique est amenée à
 *     l'écran et mise en évidence.
 *   • rubriques EMPILÉES en colonnes (plus de grands vides entre une
 *     rubrique courte et la suivante) ; OÙ L'ON EST : rubrique, page et onglet en
 *     cours marqués (« Vous êtes ici », `aria-current`).
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, ElementRef, type OnDestroy, type OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavigationService } from '../services/navigation.service';
import { filterSections } from '../domain/nav-views';
import { itemActions } from '../domain/catalog';
import type { NavEntry, NavItem } from '../domain/nav-types';

@Component({
  selector: 'k-mega-menu',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, IconComponent],
  templateUrl: './mega-menu.component.html',
  styleUrl: './mega-menu.component.scss',
})
export class MegaMenuComponent implements OnInit, OnDestroy {
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly query = signal('');
  readonly columns = computed(() => filterSections(this.nav.catalog, this.nav.index, this.query()));
  /** Page en cours (rubrique, page, onglet), pour la marquer. */
  readonly here = computed(() => this.nav.active());
  private returnTo: HTMLElement | null = null;

  ngOnInit(): void {
    const active = document.activeElement as HTMLElement | null;
    this.returnTo = active?.closest<HTMLElement>('[aria-controls="nav-mega"]')
      ?? document.querySelector<HTMLElement>('[data-testid="nav-mega-toggle"]')
      ?? document.querySelector<HTMLElement>('[data-testid="crumb-section"]');
    document.addEventListener('pointerdown', this.outside, { capture: true });
    setTimeout(() => {
      const section = this.nav.megaSection();
      const col = section ? this.host.nativeElement.querySelector<HTMLElement>(`[data-testid="nav-mega-col-${CSS.escape(section)}"]`) : null;
      col?.scrollIntoView({ block: 'nearest' });
      (col ?? this.host.nativeElement).querySelector<HTMLElement>('[data-nav-link]')?.focus();
    });
  }

  ngOnDestroy(): void {
    document.removeEventListener('pointerdown', this.outside, { capture: true });
  }

  actions(item: NavItem): NavEntry[] {
    return itemActions(item).map((c) => this.nav.entry(c.id)).filter((e): e is NavEntry => !!e);
  }

  close(restoreFocus = true): void {
    this.nav.closeSurface('mega');
    const target = this.returnTo;
    if (restoreFocus) setTimeout(() => target?.focus());
  }

  private readonly outside = (event: Event): void => {
    const t = event.target as HTMLElement;
    if (this.host.nativeElement.contains(t) || t.closest('[aria-controls="nav-mega"]')) return;
    this.close(false);
  };

  onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    const inFilter = target.tagName === 'INPUT';
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (inFilter && this.query()) { this.query.set(''); return; }
      this.close();
      return;
    }
    if (inFilter) {
      if (event.key === 'ArrowDown') { event.preventDefault(); this.host.nativeElement.querySelector<HTMLElement>('[data-nav-link]')?.focus(); }
      return;
    }
    if ((event.key === 'f' || event.key === 'F') && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      this.host.nativeElement.querySelector<HTMLInputElement>('[data-testid="nav-mega-filter"]')?.focus();
      return;
    }
    const cols = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.col')];
    const col = target.closest<HTMLElement>('.col');
    if (!col) return;
    const ci = cols.indexOf(col);
    const links = [...col.querySelectorAll<HTMLElement>('[data-nav-link]')];
    const li = links.indexOf(target);
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowDown') next = links[Math.min(links.length - 1, li + 1)];
    else if (event.key === 'ArrowUp') next = li <= 0 ? this.host.nativeElement.querySelector<HTMLElement>('[data-testid="nav-mega-filter"]') ?? undefined : links[li - 1];
    else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const other = cols[ci + (event.key === 'ArrowRight' ? 1 : -1)];
      const otherLinks = other ? [...other.querySelectorAll<HTMLElement>('[data-nav-link]')] : [];
      next = otherLinks[Math.min(otherLinks.length - 1, Math.max(0, li))];
    } else if (event.key === 'Home') next = links[0];
    else if (event.key === 'End') next = links[links.length - 1];
    if (next) { event.preventDefault(); next.focus(); }
  }
}
