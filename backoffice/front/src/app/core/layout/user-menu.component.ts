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
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { AuthService } from '../auth/auth.service';
import { THEMES, UiService } from '../ui/ui.service';
import { NavigationService } from '../navigation/services/navigation.service';
import { MenuPopover } from '../navigation/services/popover';

@Component({
  selector: 'app-user-menu',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IconComponent],
  templateUrl: './user-menu.component.html',
  styleUrl: './user-menu.component.scss',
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
