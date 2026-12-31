/* =============================================================================
 * NAVIGATION · popover.ts — Comportement commun des menus de l'en-tête.
 * -----------------------------------------------------------------------------
 * « Créer », « Compte », « Récents », « +N » : un bouton
 * (`aria-haspopup="menu"`, `aria-expanded`) qui ouvre un `role="menu"`.
 * Un seul comportement, écrit une fois :
 *
 *   • ouverture au clic ou au clavier (focus sur le premier élément) ;
 *   • ↑ ↓ Début Fin entre les éléments (`menuStep`, pur et testé) ;
 *   • Échap ferme et REND le focus au bouton ; Tab ou un clic ailleurs ferme.
 *
 * L'état « ouvert » est un signal fourni par le composant (local, ou une
 * surface du `NavigationService` quand un raccourci global l'ouvre aussi).
 * ========================================================================== */
import type { WritableSignal } from '@angular/core';
import { menuStep } from '../domain/nav-keys';

const ITEMS = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="radio"]';

export class MenuPopover {
  constructor(
    /** Élément qui contient le bouton ET le menu. */
    private readonly root: () => HTMLElement,
    /** État ouvert / fermé. */
    private readonly state: { get: () => boolean; set: (open: boolean) => void },
  ) {}

  /** Raccourci : état porté par un signal local. */
  static local(root: () => HTMLElement, open: WritableSignal<boolean>): MenuPopover {
    return new MenuPopover(root, { get: () => open(), set: (v) => open.set(v) });
  }

  get isOpen(): boolean { return this.state.get(); }

  toggle(focusFirst = false): void {
    if (this.isOpen) this.close(false); else this.open(focusFirst);
  }

  open(focusFirst = false): void {
    this.state.set(true);
    this.listen();
    if (focusFirst) setTimeout(() => this.items()[0]?.focus());
  }

  /** Ferme ; `restoreFocus` : rend le focus au bouton (Échap, choix au clavier). */
  close(restoreFocus = true): void {
    this.unlisten();
    if (!this.isOpen) return;
    this.state.set(false);
    if (restoreFocus) setTimeout(() => this.trigger()?.focus());
  }

  /** À brancher sur `keydown` du menu. */
  onKey(event: KeyboardEvent): void {
    const items = this.items();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = menuStep(items.length, at, event.key);
    if (next !== null) { event.preventDefault(); items[next]?.focus(); return; }
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.close(true); return; }
    if (event.key === 'Tab') this.close(false);
  }

  /** Abonnement à la fermeture extérieure : à appeler quand l'état a été ouvert ailleurs (raccourci global). */
  listen(): void {
    document.addEventListener('pointerdown', this.outside, { capture: true });
    document.addEventListener('keydown', this.escape);
  }

  private unlisten(): void {
    document.removeEventListener('pointerdown', this.outside, { capture: true });
    document.removeEventListener('keydown', this.escape);
  }

  private items(): HTMLElement[] {
    return [...this.root().querySelectorAll<HTMLElement>(`[role="menu"] ${ITEMS}`)].filter((el) => !el.hasAttribute('disabled'));
  }

  private trigger(): HTMLElement | null {
    return this.root().querySelector<HTMLElement>('[aria-haspopup="menu"]');
  }

  private readonly outside = (event: Event): void => {
    if (this.root().contains(event.target as Node)) return;
    this.close(false);
  };

  /** Échap où que soit le focus (menu ouvert au clic puis souris ailleurs). */
  private readonly escape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || !this.isOpen) return;
    event.preventDefault();
    this.close(true);
  };
}
