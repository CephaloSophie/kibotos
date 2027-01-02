/* =============================================================================
 * COMPONENTS · sidebar.component.ts — Le menu de gauche.
 * -----------------------------------------------------------------------------
 * Trois mises en page, lues sur `<html>` et `UiService` (aucune liste en dur :
 * tout vient de `navigation/navigation.catalog.json`) :
 *
 *   • COMPLÈTE (≥ 1 024 px, défaut) : marque, arbre à 3 niveaux
 *     (`<k-nav-tree>`), pied « Réduire le menu » + version ;
 *   • RAIL (préférence `[` ou bouton) : une tuile par rubrique + volet
 *     (`<k-nav-rail>`) ;
 *   • TIROIR (< 1 024 px) : caché, ouvert par ☰ (en-tête) ; voile, focus
 *     piégé ; Échap, clic sur le voile ou navigation le ferment et le focus
 *     revient au ☰.
 *
 * Thème et profil ont quitté le pied (menu Compte de l'en-tête). La version
 * affichée est LUE dans `backoffice/front/package.json`.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { NavTreeComponent } from '../navigation/components/nav-tree.component';
import { NavRailComponent } from '../navigation/components/nav-rail.component';
import { NavigationService } from '../navigation/services/navigation.service';
import { UiService } from '../ui/ui.service';
import packageJson from '../../../../package.json';

/** Version du back-office, lue dans son `package.json` au moment du build. */
export const BACK_OFFICE_VERSION: string = (packageJson as { version?: string }).version ?? '';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]';

@Component({
  selector: 'app-sidebar',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, IconComponent, NavTreeComponent, NavRailComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  readonly ui = inject(UiService);
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly version = BACK_OFFICE_VERSION;

  readonly drawer = computed(() => this.ui.narrow());
  /** Le rail n'existe qu'en mise en page complète (le tiroir montre toujours l'arbre). */
  readonly rail = computed(() => this.ui.sidebarCollapsed() && !this.ui.narrow());

  constructor() {
    // Tiroir ouvert : le focus entre dans le menu (sur la ligne active de l'arbre).
    effect(() => {
      if (!this.drawer() || !this.nav.drawerOpen()) return;
      setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('li[role="treeitem"][tabindex="0"]')?.focus());
    });
    // Passage en grand écran : un tiroir resté ouvert se ferme.
    effect(() => { if (!this.drawer() && this.nav.drawerOpen()) this.nav.drawerOpen.set(false); });
  }

  closeDrawer(): void {
    if (!this.nav.drawerOpen()) return;
    this.nav.drawerOpen.set(false);
    setTimeout(() => document.querySelector<HTMLElement>('[data-testid="nav-burger"]')?.focus());
  }

  /** Tiroir : Échap ferme, Tab tourne dans le menu (focus piégé). */
  onKey(event: KeyboardEvent): void {
    if (!this.drawer() || !this.nav.drawerOpen()) return;
    if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); this.closeDrawer(); return; }
    if (event.key !== 'Tab') return;
    const items = [...this.host.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null && el.tabIndex >= 0);
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (this.drawer() && this.nav.drawerOpen() && !event.defaultPrevented) { event.preventDefault(); this.closeDrawer(); }
  }
}
