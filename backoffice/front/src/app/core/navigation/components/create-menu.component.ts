/* =============================================================================
 * NAVIGATION · create-menu.component.ts — Le menu « + Créer » de l'en-tête.
 * -----------------------------------------------------------------------------
 * Les actions « créer » du catalogue (`kind: "action"`) sortent de
 * l'arbre : elles sont ici, groupées par rubrique (`createEntries`), avec
 * l'icône de leur page en couleur de rubrique. `Alt+N` l'ouvre ; ↑ ↓ Entrée.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, untracked } from '@angular/core';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavigationService } from '../services/navigation.service';
import { MenuPopover } from '../services/popover';
import type { NavEntry } from '../domain/nav-types';

@Component({
  selector: 'k-create-menu',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IconComponent],
  template: `
    <button type="button" class="nav-btn create-btn" [class.on]="nav.createOpen()" aria-haspopup="menu" [attr.aria-expanded]="nav.createOpen()"
            aria-controls="nav-create-menu" (click)="menu.toggle($event.detail === 0)" (keydown.arrowdown)="$event.preventDefault(); menu.open(true)"
            title="Créer… (Alt N)" data-testid="create-toggle">
      <k-icon name="plus" [size]="15" /><span class="lbl">Créer</span><k-icon name="chevron-down" [size]="13" />
    </button>
    @if (nav.createOpen()) {
      <div class="nav-pop nav-menu create" id="nav-create-menu" role="menu" aria-label="Créer" (keydown)="menu.onKey($event)" data-testid="create-menu">
        @for (g of nav.createGroups; track g.section.id) {
          <div class="nav-menu-title" role="presentation">{{ g.section.label }}</div>
          @for (a of g.actions; track a.id) {
            <button type="button" role="menuitem" class="nav-mi acc" [style.--acc]="a.sectionColor" (click)="pick(a)" [attr.data-testid]="'create-' + a.id">
              <span class="ic"><k-icon [name]="parentIcon(a)" [size]="15" /></span><span class="grow">{{ a.label }}</span>
            </button>
          }
        }
      </div>
    }
  `,
  styles: [`
    :host { position: relative; display: inline-flex; }
    .create { right: 0; top: calc(100% + 8px); width: 300px; }
    @media (max-width: 1023.98px) { .lbl { display: none; } }
  `],
})
export class CreateMenuComponent {
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly menu = new MenuPopover(() => this.host.nativeElement, {
    get: () => this.nav.createOpen(),
    set: (open) => (open ? this.nav.openSurface('create') : this.nav.closeSurface('create')),
  });
  private wasOpen = false;

  constructor() {
    // Ouvert par Alt+N (raccourci global) : focus sur la première action.
    effect(() => {
      const open = this.nav.createOpen();
      untracked(() => {
        if (open && !this.wasOpen) {
          this.menu.listen();
          setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('[role="menuitem"]')?.focus());
        }
        this.wasOpen = open;
      });
    });
  }

  parentIcon(entry: NavEntry): string {
    return (entry.parentId && this.nav.entry(entry.parentId)?.icon) || entry.icon;
  }

  pick(entry: NavEntry): void {
    this.menu.close(false);
    this.nav.open(entry);
  }
}
