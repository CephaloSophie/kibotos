/* =============================================================================
 * SHARED · page-header.component.ts
 * -----------------------------------------------------------------------------
 * En-tête de page STICKY qui reste visible pendant le scroll. Résout la
 * douleur UX signalée : « je dois remonter en haut pour rafraîchir puis
 * redescendre » — le bouton reste toujours à portée.
 *
 * Slot-projection : titre + éventuelle icône + actions à droite.
 *
 * Usage :
 *   <k-page-header title="Boutique" icon="bag">
 *     <button class="btn btn-secondary" (click)="reload()">↻ Rafraîchir</button>
 *     <a class="btn btn-primary" routerLink="/tournaments/new">+ Nouveau</a>
 *   </k-page-header>
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { IconComponent } from './icon.component';

@Component({
  selector: 'k-page-header',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [IconComponent],
  template: `
    <header class="page-header">
      <div class="title-wrap">
        @if (icon) { <span class="title-icon"><k-icon [name]="icon" [size]="26" /></span> }
        <h1>{{ title }}<span class="accent">{{ suffix }}</span></h1>
      </div>
      <div class="header-actions">
        <ng-content></ng-content>
      </div>
    </header>
    @if (subtitle) { <p class="page-subtitle">{{ subtitle }}</p> }
  `,
  styles: [`
    :host { display: block; }
    .title-wrap { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .title-icon {
      display: inline-flex;
      align-items: center; justify-content: center;
      width: 44px; height: 44px;
      border-radius: var(--radius-sm);
      background: var(--primary-glow);
      color: var(--primary);
      flex-shrink: 0;
    }
  `],
})
export class PageHeaderComponent {
  @Input() title = '';
  @Input() suffix = '';
  @Input() subtitle = '';
  @Input() icon?: string;
}
