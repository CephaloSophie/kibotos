/* =============================================================================
 * NAVIGATION · command-palette.component.ts — Raccourcis et surfaces globales.
 * -----------------------------------------------------------------------------
 * `<k-command-palette />`, posé UNE fois dans `app.component` :
 *
 *   • les RACCOURCIS CLAVIER globaux — décidés par `nav-keys.ts` (pur et
 *     testé) : Ctrl/⌘ K et « / » (recherche), « ? » (aide), « [ » (rail),
 *     Alt+R (Rubriques), Alt+N (Créer), « S » (page courante en favori),
 *     « G » puis lettre (page) ou chiffre (n-ième favori). Écoutés sur
 *     `window` : une page qui traite une touche (`preventDefault`) la garde ;
 *     jamais pendant une saisie, dans un éditeur de code ou une boîte modale ;
 *   • la recherche en FEUILLE plein écran (fenêtre < 760 px : le champ de
 *     l'en-tête n'y est qu'une loupe) — `data-testid="nav-palette"` conservé ;
 *   • l'aide des raccourcis et la boîte « Gérer mes favoris ».
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { NavigationService } from '../services/navigation.service';
import { NavSearchComponent } from './nav-search.component';
import { ShortcutsHelpComponent } from './shortcuts-help.component';
import { FavoritesManagerComponent } from './favorites-manager.component';
import { IDLE_SEQUENCE, globalKeyAction, isInModal, isTypingTarget, sequenceStep, type KeyTarget } from '../domain/nav-keys';
import { favoriteAt } from '../domain/nav-prefs';
import { UiService } from '../../ui/ui.service';

@Component({
  selector: 'k-command-palette',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NavSearchComponent, ShortcutsHelpComponent, FavoritesManagerComponent],
  template: `
    @if (nav.searchOpen() && ui.tiny()) {
      <div class="backdrop" (click)="nav.closeSearch()">
        <div class="sheet" role="dialog" aria-modal="true" aria-label="Rechercher dans le back-office" (click)="$event.stopPropagation()" data-testid="nav-palette">
          <k-nav-search mode="sheet" [autofocus]="true" (picked)="nav.closeSearch()" (dismissed)="nav.closeSearch()" />
        </div>
      </div>
    }
    <!-- Chargés à la première ouverture (bundle initial plus léger). -->
    @if (nav.helpOpen()) { @defer (on immediate) { <k-shortcuts-help /> } }
    @if (nav.managerOpen()) { @defer (on immediate) { <k-favorites-manager /> } }
  `,
  styles: [`
    .backdrop { position: fixed; inset: 0; z-index: 120; background: var(--scrim); backdrop-filter: blur(3px); animation: fade .12s ease-out; }
    .sheet { position: fixed; inset: 0; background: var(--pop-bg); display: flex; flex-direction: column; }
    .sheet k-nav-search { flex: 1; min-height: 0; }
    @keyframes fade { from { opacity: 0; } }
  `],
})
export class CommandPaletteComponent {
  readonly nav = inject(NavigationService);
  readonly ui = inject(UiService);
  private sequence = IDLE_SEQUENCE;

  @HostListener('window:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    const target = event.target as (KeyTarget & Element) | null;
    const ctx = { typing: isTypingTarget(target), modal: isInModal(target) || this.modalOpen(), defaultPrevented: event.defaultPrevented };
    const action = globalKeyAction(event, ctx);
    if (action) {
      event.preventDefault();
      this.sequence = IDLE_SEQUENCE;
      this.run(action);
      return;
    }
    // Séquences « G puis… » : seulement hors saisie, sans modificateur.
    if (ctx.typing || ctx.modal || ctx.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    const step = sequenceStep(this.sequence, event.key, Date.now(), this.nav.shortcutMap);
    const pending = this.sequence.pending;
    this.sequence = step.state;
    if (pending || step.state.pending) event.preventDefault();
    if (!step.hit) return;
    if (step.hit.type === 'entry') {
      const entry = this.nav.entry(step.hit.id);
      if (entry) this.nav.open(entry);
    } else {
      const id = favoriteAt(this.nav.favorites(), step.hit.n);
      const entry = id ? this.nav.entry(id) : null;
      if (entry) this.nav.open(entry);
    }
  }

  /** Une boîte modale (popups du BO, aide, favoris) est ouverte : elle garde le clavier. */
  private modalOpen(): boolean {
    return this.nav.helpOpen() || this.nav.managerOpen() || !!document.querySelector('[aria-modal="true"]');
  }

  private run(action: NonNullable<ReturnType<typeof globalKeyAction>>): void {
    switch (action) {
      case 'search':
        if (this.nav.searchOpen()) {
          this.nav.closeSearch();
          (document.activeElement as HTMLElement | null)?.blur?.();
        } else this.nav.openSearch();
        break;
      case 'help': this.nav.toggleSurface('help'); break;
      case 'rail': if (!this.ui.narrow()) this.ui.toggleSidebar(); break;
      case 'mega': if (this.nav.megaOpen()) this.nav.closeSurface('mega'); else this.nav.openMega(null); break;
      case 'create': this.nav.toggleSurface('create'); break;
      case 'favorite': {
        const id = this.nav.activeId();
        if (id) this.nav.toggleFavorite(id);
        break;
      }
    }
  }
}
