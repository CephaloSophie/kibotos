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
import { Component, ElementRef, HostListener, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { NavTreeComponent } from '../navigation/nav-tree.component';
import { NavRailComponent } from '../navigation/nav-rail.component';
import { NavigationService } from '../navigation/navigation.service';
import { UiService } from '../ui/ui.service';
import packageJson from '../../../../package.json';

/** Version du back-office, lue dans son `package.json` au moment du build. */
export const BACK_OFFICE_VERSION: string = (packageJson as { version?: string }).version ?? '';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, IconComponent, NavTreeComponent, NavRailComponent],
  template: `
    @if (drawer() && nav.drawerOpen()) { <div class="scrim" (click)="closeDrawer()" aria-hidden="true"></div> }
    <aside class="sidebar" [class.rail]="rail()" [class.drawer]="drawer()" [class.open]="drawer() && nav.drawerOpen()"
           [attr.aria-hidden]="drawer() && !nav.drawerOpen() ? 'true' : null" [attr.inert]="drawer() && !nav.drawerOpen() ? '' : null"
           [attr.role]="drawer() ? 'dialog' : null" [attr.aria-modal]="drawer() && nav.drawerOpen() ? 'true' : null"
           [attr.aria-label]="drawer() ? 'Menu' : null" id="nav-drawer" data-testid="nav-drawer" (keydown)="onKey($event)">
      <div class="brand">
        <a class="logo" routerLink="/home" title="Kibôtos Back-office — Accueil">
          <img class="mark" src="brand/kibotos.svg" alt="" aria-hidden="true">
          <span class="txt"><strong>Kibôtos</strong><em>Back-office</em></span>
        </a>
        @if (drawer()) {
          <button type="button" class="icon-btn" (click)="closeDrawer()" aria-label="Fermer le menu" title="Fermer (Échap)"><k-icon name="x" [size]="18" /></button>
        } @else if (!rail()) {
          <button type="button" class="icon-btn" (click)="ui.toggleSidebar()" aria-label="Réduire le menu en rail d'icônes" title="Réduire en rail d'icônes ( [ )"
                  data-testid="nav-rail-toggle"><k-icon name="panel-left" [size]="17" /></button>
        }
      </div>

      @if (rail()) {
        <nav class="scroll rail-scroll" aria-label="Menu principal">@defer (on immediate) { <k-nav-rail /> }</nav>
      } @else {
        <nav class="scroll" aria-label="Menu principal"><k-nav-tree /></nav>
      }

      @if (!drawer()) {
        <div class="foot">
          @if (rail()) {
            <button type="button" class="collapse" (click)="ui.toggleSidebar()" aria-label="Étendre le menu" title="Étendre le menu ( [ )"
                    data-testid="nav-rail-toggle"><k-icon name="panel-left" [size]="17" /></button>
          } @else {
            <button type="button" class="collapse" (click)="ui.toggleSidebar()" title="Réduire le menu en rail d'icônes ( [ )" data-testid="nav-collapse">
              <k-icon name="chevron-left" [size]="15" /><span>Réduire le menu</span>
            </button>
            @if (version) { <span class="ver" data-testid="nav-version" [title]="'Back-office version ' + version">v{{ version }}</span> }
          }
        </div>
      }
    </aside>
  `,
  styles: [`
    :host { display: block; min-height: 0; }
    .sidebar { width: var(--nav-w); height: 100vh; background: var(--nav-bg); border-right: 1px solid var(--border);
      display: flex; flex-direction: column; position: relative; z-index: 47; transition: width var(--tr); }
    .sidebar.rail { width: var(--nav-rail-w); }

    .brand { height: var(--hd-row1); flex: none; display: flex; align-items: center; gap: 8px; padding: 0 10px 0 14px; border-bottom: 1px solid var(--border); }
    .logo { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; color: var(--nav-fg-strong); text-decoration: none; border-radius: 8px; }
    .mark { width: 51px; height: 34px; flex: none; object-fit: contain; filter: drop-shadow(0 2px 5px color-mix(in srgb, var(--primary) 24%, transparent)); }
    .txt { display: flex; flex-direction: column; line-height: 1.1; min-width: 0; }
    .txt strong { font-size: 15px; font-weight: 800; letter-spacing: .2px; color: var(--nav-active-fg); }
    .txt em { font-style: normal; font-size: 10.5px; color: var(--nav-muted); letter-spacing: .6px; text-transform: uppercase; font-weight: 600; }
    .icon-btn { width: 32px; height: 32px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px;
      color: var(--nav-muted); background: none; border: 0; cursor: pointer; }
    .icon-btn:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .rail .brand { padding: 0; justify-content: center; }
    .rail .logo { flex: none; }
    .rail .txt { display: none; }

    .scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 8px 8px 12px; scrollbar-width: thin; }
    .rail-scroll { overflow: visible; padding: 0; }

    .foot { flex: none; border-top: 1px solid var(--border); padding: 6px 8px; display: flex; align-items: center; gap: 6px; }
    .collapse { flex: 1; display: flex; align-items: center; gap: 10px; height: 34px; padding: 0 10px; border-radius: 8px; color: var(--nav-muted);
      font: inherit; font-size: 12.5px; font-weight: 500; background: none; border: 0; cursor: pointer; }
    .collapse:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .rail .foot { justify-content: center; }
    .rail .collapse { flex: none; width: 40px; justify-content: center; padding: 0; }
    .ver { font: 600 10.5px var(--font-mono); color: var(--nav-muted); padding: 2px 8px; border: 1px solid var(--border); border-radius: 999px; flex: none; }

    /* Tiroir (< 1 024 px) */
    .sidebar.drawer { position: fixed; left: 0; top: 0; bottom: 0; width: min(300px, 86vw); transform: translateX(-102%); visibility: hidden;
      transition: transform var(--tr), visibility 0s linear .2s; box-shadow: var(--shadow-lg); z-index: 105; }
    .sidebar.drawer.open { transform: none; visibility: visible; transition: transform var(--tr); }
    .scrim { position: fixed; inset: 0; background: var(--scrim); z-index: 104; }
  `],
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
