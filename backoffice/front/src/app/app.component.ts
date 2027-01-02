import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { HeaderComponent } from './core/layout/header.component';
import { SidebarComponent } from './core/layout/sidebar.component';
import { CommandPaletteComponent } from './core/navigation/components/command-palette.component';
import { DialogHostComponent } from './shared/components/dialog-host.component';

/**
 * La coquille : menu, en-tête, contenu. L'en-tête vient avant le menu dans le
 * document pour que Tab passe par la recherche d'abord ; la grille les place.
 */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, DialogHostComponent, CommandPaletteComponent],
  template: `
    @if (auth.staff()) {
      <a class="skip" href="#contenu" (click)="skip($event)">Aller au contenu</a>
      <div class="layout">
        <app-header class="head" />
        <app-sidebar class="side" />
        <main class="content" id="contenu" tabindex="-1"><router-outlet /></main>
      </div>
      <k-command-palette />
    } @else {
      <router-outlet />
    }
    <k-dialog-host />
  `,
  styles: [`
    .layout { display: grid; grid-template: "side head" auto "side main" minmax(0, 1fr) / auto minmax(0, 1fr); height: 100vh; overflow: hidden; }
    .head { grid-area: head; min-width: 0; }
    .side { grid-area: side; }
    .content { grid-area: main; min-width: 0; overflow-y: auto; padding: 24px; background: var(--bg-app); outline: none; }
    .skip { position: fixed; left: 12px; top: -60px; z-index: 200; padding: 8px 14px; border-radius: var(--radius-sm); background: var(--pop-bg);
      color: var(--nav-fg-strong); border: 1px solid var(--border-strong); box-shadow: var(--shadow-lg); font-weight: 600; }
    .skip:focus { top: 12px; }
    @media (max-width: 1023.98px) { .content { padding: 18px 16px 32px; } }
  `],
})
export class AppComponent {
  readonly auth = inject(AuthService);

  skip(event: Event): void {
    event.preventDefault();
    document.getElementById('contenu')?.focus();
  }
}
