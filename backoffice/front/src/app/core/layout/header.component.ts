/* =============================================================================
 * COMPONENTS · header.component.ts — L'en-tête du back-office.
 * -----------------------------------------------------------------------------
 * L'en-tête ACCÉLÈRE (le menu de gauche oriente, l'Accueil cartographie) :
 *
 *   Rangée 1 (56 px) : ☰ (< 1 024 px) · fil d'Ariane [rubrique] › page › onglet ☆
 *                      · RECHERCHE (champ, liste sous le champ) · + Créer ▾ · ⌨ · Compte
 *   Rangée 2 (40 px) : barre de favoris (`<k-fav-bar>`) — masquable (menu Compte)
 *
 * Fil d'Ariane par SEGMENTS : le dernier n'est jamais tronqué ; sous 1 024 px
 * les segments du milieu disparaissent ; sous 760 px seul le libellé courant
 * reste. Le segment rubrique ouvre le méga-menu sur sa colonne ; l'étoile
 * ajoute la page courante aux favoris (raccourci S).
 * ========================================================================== */
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { NavigationService } from '../navigation/navigation.service';
import { NavSearchComponent } from '../navigation/nav-search.component';
import { CreateMenuComponent } from '../navigation/create-menu.component';
import { FavBarComponent } from '../navigation/fav-bar.component';
import { MegaMenuComponent } from '../navigation/mega-menu.component';
import { UserMenuComponent } from './user-menu.component';
import { UiService } from '../ui/ui.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, IconComponent, NavSearchComponent, CreateMenuComponent, FavBarComponent, MegaMenuComponent, UserMenuComponent],
  template: `
    <header class="hd">
      <div class="row1">
        @if (ui.narrow()) {
          <button type="button" class="nav-icon-btn burger" (click)="nav.drawerOpen.set(true)" aria-label="Ouvrir le menu" [attr.aria-expanded]="nav.drawerOpen()"
                  aria-controls="nav-drawer" data-testid="nav-burger"><k-icon name="menu" [size]="19" /></button>
        }
        <nav class="crumbs" aria-label="Fil d'Ariane" data-testid="crumbs">
          @if (nav.crumbs(); as c) {
            <button type="button" class="crumb section acc" [class.mid]="!!c.child" [style.--acc]="c.color"
                    [attr.aria-expanded]="nav.megaOpen() && nav.megaSection() === c.sectionId" aria-controls="nav-mega"
                    (click)="openSection(c.sectionId)" [title]="'Toutes les pages de « ' + c.section + ' »'" data-testid="crumb-section">
              <span class="nav-tile sm"><k-icon [name]="c.sectionIcon" [size]="12" /></span><span class="txt long">{{ c.section }}</span><span class="txt short">{{ c.sectionShort }}</span>
            </button>
            <span class="sep" [class.mid]="!!c.child" aria-hidden="true"><k-icon name="chevron-right" [size]="13" /></span>
            @if (c.child) {
              <a class="crumb mid" [routerLink]="c.item.path"><span class="txt">{{ c.item.label }}</span></a>
              <span class="sep mid" aria-hidden="true"><k-icon name="chevron-right" [size]="13" /></span>
              <span class="crumb cur" aria-current="page" data-testid="crumb-current">{{ c.child.label }}</span>
            } @else {
              <span class="crumb cur" aria-current="page" data-testid="crumb-current">{{ c.item.label }}</span>
            }
            <button type="button" class="nav-icon-btn star" [class.on]="nav.isFavorite(c.current.id)" (click)="nav.toggleFavorite(c.current.id)"
                    [attr.aria-pressed]="nav.isFavorite(c.current.id)" [attr.aria-label]="nav.isFavorite(c.current.id) ? 'Retirer cette page des favoris' : 'Ajouter cette page aux favoris'"
                    [title]="(nav.isFavorite(c.current.id) ? 'Retirer des favoris' : 'Ajouter aux favoris') + ' (S)'" data-testid="crumb-star">
              <k-icon name="star" [size]="14" [filled]="nav.isFavorite(c.current.id)" />
            </button>
          } @else {
            <a routerLink="/home" class="crumb cur"><k-icon name="home" [size]="14" /><span class="txt">Back-office</span></a>
          }
        </nav>

        @if (ui.tiny()) {
          <button type="button" class="nav-icon-btn" (click)="nav.openSearch()" aria-label="Rechercher (Ctrl K)" data-testid="header-search"><k-icon name="search" [size]="18" /></button>
        } @else {
          <k-nav-search class="search" mode="dropdown" data-testid="header-search" />
        }

        <div class="right">
          <k-create-menu />
          <button type="button" class="nav-icon-btn" (click)="nav.openSurface('help')" aria-label="Raccourcis clavier (?)" title="Raccourcis clavier ( ? )"
                  data-testid="help-toggle"><k-icon name="keyboard" [size]="18" /></button>
          <app-user-menu />
        </div>
      </div>
      @if (nav.prefs().favBar) { <k-fav-bar /> }
      <!-- Chargé à la première ouverture (bundle initial plus léger). -->
      @if (nav.megaOpen()) { @defer (on immediate) { <k-mega-menu /> } }
    </header>
  `,
  styles: [`
    :host { display: block; position: relative; z-index: 46; }
    .hd { position: relative; background: var(--bg-panel); border-bottom: 1px solid var(--border); }
    .row1 { height: var(--hd-row1); display: flex; align-items: center; gap: 14px; padding: 0 16px 0 20px; }
    /* Le fil garde sa largeur naturelle ; la recherche part de 260 px et GRANDIT
     * jusqu'à 560 px dans la place restante. Le fil ne cède (ellipse des segments
     * du milieu) que si la recherche est déjà à son minimum. */
    .crumbs { display: flex; align-items: center; gap: 4px; min-width: 0; flex: 0 1 auto; font-size: 13px; white-space: nowrap; }
    .crumb { display: inline-flex; align-items: center; gap: 7px; padding: 4px 8px; border-radius: 8px; color: var(--nav-fg); font: inherit; font-weight: 500;
      background: none; border: 0; cursor: pointer; text-decoration: none; min-width: 0; }
    .crumb .txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .crumb:hover { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .crumb.cur { color: var(--nav-fg-strong); font-weight: 650; cursor: default; flex: none; }
    a.crumb.cur { cursor: pointer; }
    .crumb.cur:hover { background: none; }
    .nav-tile.sm { width: 20px; height: 20px; border-radius: 6px; }
    .sep { display: inline-flex; color: var(--nav-muted); opacity: .8; flex: none; }
    .star { width: 26px; height: 26px; }
    .search { flex: 1 1 260px; min-width: 260px; max-width: 560px; margin-left: auto; }
    .right { display: flex; align-items: center; gap: 8px; flex: none; }
    .short { display: none; }
    /* Fil plus étroit : la rubrique prend son libellé court (« Communauté »). */
    @media (max-width: 1279.98px) { .crumb .long { display: none; } .crumb .short { display: inline; } }
    @media (max-width: 1023.98px) {
      .row1 { gap: 8px; padding: 0 10px; }
      .crumbs { flex: 0 1 auto; }
      .crumbs .mid { display: none; }
      .search { min-width: 0; flex: 1; }
    }
    @media (max-width: 759.98px) {
      .crumbs .crumb.section, .crumbs .sep { display: none; }
      .crumbs { flex: 1; overflow: hidden; }
      /* La touche S et le menu ajoutent aussi aux favoris. */
      .crumbs .star { display: none; }
    }
  `],
})
export class HeaderComponent {
  readonly nav = inject(NavigationService);
  readonly ui = inject(UiService);

  openSection(sectionId: string): void {
    if (this.nav.megaOpen() && this.nav.megaSection() === sectionId) this.nav.closeSurface('mega');
    else this.nav.openMega(sectionId);
  }
}
