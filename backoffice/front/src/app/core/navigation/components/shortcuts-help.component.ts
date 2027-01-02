/* =============================================================================
 * NAVIGATION · shortcuts-help.component.ts — L'aide des raccourcis clavier.
 * -----------------------------------------------------------------------------
 * Boîte modale ouverte par « ? » (ou le bouton ⌨ de l'en-tête, ou le
 * menu Compte). Les raccourcis « G puis lettre » sont LUS dans le catalogue
 * (`shortcut`) : en ajouter un au JSON l'ajoute ici. Échap ferme et rend le
 * focus à l'élément qui l'avait.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, ElementRef, HostListener, type OnDestroy, type OnInit, inject } from '@angular/core';
import { IconComponent } from '../../../shared/components/icon.component';
import { NavigationService } from '../services/navigation.service';

@Component({
  selector: 'k-shortcuts-help',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IconComponent],
  templateUrl: './shortcuts-help.component.html',
  styleUrl: './shortcuts-help.component.scss',
})
export class ShortcutsHelpComponent implements OnInit, OnDestroy {
  readonly nav = inject(NavigationService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
  private returnTo: HTMLElement | null = null;

  /** « G puis… » : lu dans le catalogue. */
  readonly goTo = [...this.nav.shortcutMap.entries()].map(([k, e]) => ({ key: k.slice(2).toUpperCase(), label: e.label }));

  ngOnInit(): void {
    this.returnTo = document.activeElement as HTMLElement | null;
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('.close')?.focus());
  }

  ngOnDestroy(): void {
    const target = this.returnTo;
    setTimeout(() => { if (target?.isConnected) target.focus(); });
  }

  close(): void { this.nav.closeSurface('help'); }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (event.defaultPrevented) return;
    event.preventDefault();
    this.close();
  }

  /** Focus piégé dans la boîte. */
  trap(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const items = [...this.host.nativeElement.querySelectorAll<HTMLElement>('button')];
    if (items.length <= 1) { event.preventDefault(); return; }
    const first = items[0]!, last = items[items.length - 1]!;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
}
