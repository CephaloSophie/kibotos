/* =============================================================================
 * COMPONENTS · user-menu.component.ts — Le menu « Compte » de l'en-tête.
 * -----------------------------------------------------------------------------
 * Avatar (initiales), nom et rôle ; le menu réunit ce qui était
 * dispersé (pied du menu de gauche, gros bouton « Déconnexion ») :
 *
 *   Mon profil · THÈME (5 pastilles `radio`, déplacées du pied du menu) ·
 *   MENU : densité Confortable / Compacte, rubriques « focalisées / toutes
 *   dépliées », « Barre de favoris visible » (`menuitemcheckbox`) ·
 *   Raccourcis clavier · Se déconnecter.
 * ========================================================================== */
import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { AuthService } from '../auth/auth.service';
import { THEMES, UiService } from '../ui/ui.service';
import { NavigationService } from '../navigation/navigation.service';
import { MenuPopover } from '../navigation/popover';

@Component({
  selector: 'app-user-menu',
  imports: [IconComponent],
  template: `
    <button type="button" class="user" [class.on]="open()" aria-haspopup="menu" [attr.aria-expanded]="open()" aria-controls="nav-user-menu"
            (click)="menu.toggle($event.detail === 0)" (keydown.arrowdown)="$event.preventDefault(); menu.open(true)" data-testid="user-menu-toggle"
            [attr.aria-label]="'Mon compte : ' + name()">
      <span class="avatar" aria-hidden="true">{{ initials() }}</span>
      <span class="who"><b>{{ name() }}</b><small>{{ role() }}</small></span>
      <k-icon name="chevron-down" [size]="13" />
    </button>
    @if (open()) {
      <div class="nav-pop nav-menu account" id="nav-user-menu" role="menu" aria-label="Mon compte" (keydown)="menu.onKey($event)" data-testid="user-menu">
        <div class="me" role="presentation">
          <span class="avatar big" aria-hidden="true">{{ initials() }}</span>
          <div><b>{{ name() }}</b><small>{{ role() }}</small></div>
        </div>
        <hr role="separator">
        <button type="button" role="menuitem" class="nav-mi" (click)="go('/profile')"><span class="ic"><k-icon name="user" [size]="15" /></span>Mon profil</button>

        <div class="nav-menu-title" id="nav-theme-label" role="presentation">Thème</div>
        <div class="swatches" role="radiogroup" aria-labelledby="nav-theme-label">
          @for (t of themes; track t.id) {
            <button type="button" role="radio" class="swatch" [attr.aria-checked]="ui.theme() === t.id" [attr.aria-label]="t.label + ' — ' + t.hint"
                    [title]="t.label" [style.background]="t.swatch.bg" (click)="ui.setTheme(t.id)" [attr.data-testid]="'theme-' + t.id">
              <span class="dot" [style.background]="t.swatch.primary"></span>
            </button>
          }
        </div>

        <div class="nav-menu-title" role="presentation">Menu</div>
        <div class="row-seg" role="presentation">
          <div class="nav-seg" role="group" aria-label="Densité">
            <button type="button" role="menuitemradio" [attr.aria-checked]="nav.prefs().density === 'comfortable'" (click)="nav.setPref('density', 'comfortable')">Confortable</button>
            <button type="button" role="menuitemradio" [attr.aria-checked]="nav.prefs().density === 'compact'" (click)="nav.setPref('density', 'compact')" data-testid="density-compact">Compact</button>
          </div>
        </div>
        <button type="button" role="menuitemcheckbox" class="nav-mi" [attr.aria-checked]="nav.prefs().sectionMode === 'all'"
                (click)="nav.setPref('sectionMode', nav.prefs().sectionMode === 'all' ? 'focus' : 'all')" data-testid="pref-sections-all">
          <span class="ic check"><k-icon [name]="nav.prefs().sectionMode === 'all' ? 'check' : 'layers'" [size]="15" /></span>Rubriques toutes dépliées
        </button>
        <button type="button" role="menuitemcheckbox" class="nav-mi" [attr.aria-checked]="nav.prefs().favBar"
                (click)="nav.setPref('favBar', !nav.prefs().favBar)" data-testid="pref-fav-bar">
          <span class="ic check"><k-icon [name]="nav.prefs().favBar ? 'check' : 'star'" [size]="15" /></span>Barre de favoris visible
        </button>
        <button type="button" role="menuitem" class="nav-mi" (click)="help()"><span class="ic"><k-icon name="keyboard" [size]="15" /></span>Raccourcis clavier<span class="hint"><kbd class="nav-kbd">?</kbd></span></button>
        <hr role="separator">
        <button type="button" role="menuitem" class="nav-mi danger" (click)="logout()" data-testid="logout"><span class="ic"><k-icon name="log-out" [size]="15" /></span>Se déconnecter</button>
      </div>
    }
  `,
  styles: [`
    :host { position: relative; display: inline-flex; }
    .user { display: inline-flex; align-items: center; gap: 9px; height: 38px; padding: 0 8px 0 4px; border-radius: 10px; border: 0; background: none;
      color: var(--nav-fg); cursor: pointer; font: inherit; }
    .user:hover, .user.on { background: var(--nav-hover-bg); color: var(--nav-fg-strong); }
    .avatar { width: 30px; height: 30px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; flex: none;
      font-weight: 800; font-size: 12px; background: linear-gradient(135deg, var(--primary-light), var(--primary)); color: var(--text-inverse); }
    .avatar.big { width: 38px; height: 38px; font-size: 13px; }
    .who { display: flex; flex-direction: column; line-height: 1.15; text-align: left; }
    .who b { font-size: 12.5px; color: var(--nav-fg-strong); }
    .who small { font-size: 10.5px; color: var(--nav-muted); font-weight: 600; text-transform: uppercase; letter-spacing: .5px; }
    .account { right: 0; top: calc(100% + 8px); width: 290px; }
    .me { display: flex; gap: 10px; align-items: center; padding: 8px 10px 4px; }
    .me b { display: block; font-size: 14px; color: var(--nav-fg-strong); }
    .me small { display: block; font-size: 11.5px; color: var(--pop-muted); }
    .swatches { display: flex; gap: 6px; padding: 2px 10px 8px; }
    .swatch { width: 40px; height: 30px; border-radius: 8px; border: 2px solid var(--border-strong); display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer; padding: 0; }
    .swatch[aria-checked="true"] { border-color: var(--nav-focus); box-shadow: 0 0 0 2px var(--primary-glow); }
    .swatch .dot { width: 12px; height: 12px; border-radius: 50%; }
    .row-seg { padding: 2px 10px 6px; }
    .check { color: var(--nav-fg) !important; }
    @media (max-width: 1023.98px) { .who { display: none; } }
  `],
})
export class UserMenuComponent {
  readonly ui = inject(UiService);
  readonly nav = inject(NavigationService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly themes = THEMES;
  readonly open = signal(false);
  readonly menu = MenuPopover.local(() => this.host.nativeElement, this.open);

  readonly name = computed(() => this.auth.staff()?.displayName ?? 'Mon compte');
  readonly role = computed(() => this.auth.staff()?.roleLabel ?? '');
  readonly initials = computed(() => {
    const parts = this.name().trim().split(/[\s._-]+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase();
  });

  go(path: string): void {
    this.menu.close(false);
    void this.router.navigate([path]);
  }

  help(): void {
    this.menu.close(false);
    this.nav.openSurface('help');
  }

  logout(): void {
    this.menu.close(false);
    void this.auth.logout();
  }
}
