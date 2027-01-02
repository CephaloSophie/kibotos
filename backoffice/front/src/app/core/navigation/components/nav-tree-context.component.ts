import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, inject, type OnDestroy, type OnInit } from '@angular/core';
import { IconComponent } from '../../../shared/components/icon.component';
import { menuStep } from '../domain/nav-keys';
import type { NavEntry } from '../domain/nav-types';
import { NavigationService } from '../services/navigation.service';

/** La ligne visée, sa page et l'endroit où le menu s'ouvre. */
export interface NavTreeContext {
  key: string;
  x: number;
  y: number;
  entry: NavEntry;
  actions: NavEntry[];
}

/** Le menu contextuel d'une ligne de l'arbre : favori, créer, nouvel onglet. */
@Component({
  selector: 'k-nav-tree-context',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IconComponent],
  templateUrl: './nav-tree-context.component.html',
  styleUrl: './nav-tree-context.component.scss',
})
export class NavTreeContextComponent implements OnInit, OnDestroy {
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  @Input({ required: true }) menu!: NavTreeContext;
  /** Le menu se ferme ; `true` : le focus revient à la ligne. */
  @Output() readonly closed = new EventEmitter<boolean>();

  ngOnInit(): void {
    setTimeout(() => {
      this.items()[0]?.focus();
      document.addEventListener('pointerdown', this.outside, { capture: true });
    });
  }

  ngOnDestroy(): void {
    document.removeEventListener('pointerdown', this.outside, { capture: true });
  }

  private items(): HTMLElement[] {
    return [...this.host.nativeElement.querySelectorAll<HTMLElement>('.mi')];
  }

  private readonly outside = (event: Event): void => {
    if (!this.host.nativeElement.contains(event.target as Node)) this.closed.emit(false);
  };

  onKey(event: KeyboardEvent): void {
    const items = this.items();
    const next = menuStep(items.length, items.indexOf(document.activeElement as HTMLElement), event.key);
    if (next !== null) { event.preventDefault(); items[next]?.focus(); return; }
    if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); event.stopPropagation(); this.closed.emit(true); }
  }

  toggleFavorite(): void {
    this.nav.toggleFavorite(this.menu.entry.id);
    this.closed.emit(true);
  }

  open(entry: NavEntry): void {
    this.closed.emit(false);
    this.nav.open(entry);
  }

  openInNewTab(): void {
    this.closed.emit(true);
    this.nav.openInNewTab(this.menu.entry);
  }
}
