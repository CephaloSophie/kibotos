/* =============================================================================
 * NAVIGATION · shortcuts-help.component.ts — L'aide des raccourcis clavier.
 * -----------------------------------------------------------------------------
 * Boîte modale ouverte par « ? » (ou le bouton ⌨ de l'en-tête, ou le
 * menu Compte). Les raccourcis « G puis lettre » sont LUS dans le catalogue
 * (`shortcut`) : en ajouter un au JSON l'ajoute ici. Échap ferme et rend le
 * focus à l'élément qui l'avait.
 * ========================================================================== */
import { Component, ElementRef, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { IconComponent } from '../../shared/components/icon.component';
import { NavigationService } from './navigation.service';

@Component({
  selector: 'k-shortcuts-help',
  imports: [IconComponent],
  template: `
    <div class="nav-scrim" (click)="close()" aria-hidden="true"></div>
    <div class="nav-dialog keys" role="dialog" aria-modal="true" aria-labelledby="nav-keys-title" data-testid="shortcuts-help" (keydown)="trap($event)">
      <div class="nav-dialog-h">
        <k-icon name="keyboard" [size]="18" />
        <div><h2 id="nav-keys-title">Raccourcis clavier</h2><p>Actifs partout, sauf pendant la saisie dans un champ.</p></div>
        <button type="button" class="nav-icon-btn close" (click)="close()" aria-label="Fermer (Échap)" title="Fermer (Échap)"><k-icon name="x" [size]="16" /></button>
      </div>
      <div class="nav-dialog-b grid">
        <h3>Partout</h3>
        <div class="k"><span>Rechercher</span><span><kbd class="nav-kbd">{{ mod }}</kbd> <kbd class="nav-kbd">K</kbd> · <kbd class="nav-kbd">/</kbd></span></div>
        <div class="k"><span>Cette aide</span><kbd class="nav-kbd">?</kbd></div>
        <div class="k"><span>Réduire / étendre le menu</span><kbd class="nav-kbd">[</kbd></div>
        <div class="k"><span>Ouvrir « Rubriques »</span><span><kbd class="nav-kbd">Alt</kbd> <kbd class="nav-kbd">R</kbd></span></div>
        <div class="k"><span>Page courante en favori</span><kbd class="nav-kbd">S</kbd></div>
        <div class="k"><span>Menu « Créer »</span><span><kbd class="nav-kbd">Alt</kbd> <kbd class="nav-kbd">N</kbd></span></div>

        <h3>Aller à (G puis…)</h3>
        @for (s of goTo; track s.key) {
          <div class="k"><span>{{ s.label }}</span><span><kbd class="nav-kbd">G</kbd> <kbd class="nav-kbd">{{ s.key }}</kbd></span></div>
        }
        <div class="k"><span>Favori n° 1 à 9</span><span><kbd class="nav-kbd">G</kbd> <kbd class="nav-kbd">1</kbd>…<kbd class="nav-kbd">9</kbd></span></div>

        <h3>Dans le menu (arbre)</h3>
        <div class="k"><span>Ligne précédente / suivante</span><span><kbd class="nav-kbd">↑</kbd> <kbd class="nav-kbd">↓</kbd></span></div>
        <div class="k"><span>Déplier / replier, parent</span><span><kbd class="nav-kbd">→</kbd> <kbd class="nav-kbd">←</kbd></span></div>
        <div class="k"><span>Favori de la ligne</span><kbd class="nav-kbd">F</kbd></div>
        <div class="k"><span>Créer (si la page le permet)</span><kbd class="nav-kbd">N</kbd></div>
        <div class="k"><span>Aller au libellé tapé</span><span class="muted">lettres</span></div>
        <div class="k"><span>Déplier toutes les rubriques</span><kbd class="nav-kbd">*</kbd></div>

        <h3>Barre de favoris</h3>
        <div class="k"><span>Puce précédente / suivante</span><span><kbd class="nav-kbd">←</kbd> <kbd class="nav-kbd">→</kbd></span></div>
        <div class="k"><span>Déplacer la puce</span><span><kbd class="nav-kbd">Alt</kbd> <kbd class="nav-kbd">←</kbd> <kbd class="nav-kbd">→</kbd></span></div>
        <div class="k"><span>Retirer la puce</span><kbd class="nav-kbd">Suppr</kbd></div>
        <div class="k"><span>Recherche : favori · nouvel onglet</span><span><kbd class="nav-kbd">⇧</kbd><kbd class="nav-kbd">↵</kbd> · <kbd class="nav-kbd">{{ mod }}</kbd><kbd class="nav-kbd">↵</kbd></span></div>
      </div>
    </div>
  `,
  styles: [`
    .keys { width: min(700px, calc(100vw - 32px)); }
    .close { margin-left: auto; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px; padding: 6px 18px 16px; }
    @media (max-width: 640px) { .grid { grid-template-columns: 1fr; } }
    h3 { grid-column: 1 / -1; font-size: 10.5px; font-weight: 700; letter-spacing: .8px; text-transform: uppercase; color: var(--pop-muted); margin: 12px 0 2px; }
    .k { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 12.5px; min-height: 30px; border-bottom: 1px dashed var(--border); }
    .muted { color: var(--pop-muted); }
  `],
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
