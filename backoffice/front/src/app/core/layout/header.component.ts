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
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';
import { NavigationService } from '../navigation/services/navigation.service';
import { NavSearchComponent } from '../navigation/components/nav-search.component';
import { CreateMenuComponent } from '../navigation/components/create-menu.component';
import { FavBarComponent } from '../navigation/components/fav-bar.component';
import { MegaMenuComponent } from '../navigation/components/mega-menu.component';
import { UserMenuComponent } from './user-menu.component';
import { UiService } from '../ui/ui.service';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, IconComponent, NavSearchComponent, CreateMenuComponent, FavBarComponent, MegaMenuComponent, UserMenuComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  readonly nav = inject(NavigationService);
  readonly ui = inject(UiService);

  openSection(sectionId: string): void {
    if (this.nav.megaOpen() && this.nav.megaSection() === sectionId) this.nav.closeSurface('mega');
    else this.nav.openMega(sectionId);
  }
}
