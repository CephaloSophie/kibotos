import { signal, type Signal } from '@angular/core';
import { FAVORITES_GROUP_ID } from '../domain/catalog-validation';
import { isFavoritesGroupOpen, isSectionOpen, toggleSectionState, type NavPrefs, type SectionState } from '../domain/nav-prefs';
import { NAV_KEYS, readStored, store, stringList } from './nav-storage';

/** Où l'on est : la rubrique et la page de l'URL. */
interface Place { sectionId: string; itemId: string }

/** Ce qui est déplié dans le menu : rubriques et favoris (retenus), pages à onglets (pour la session). */
export class MenuFolding {
  readonly folded = signal<string[]>(stringList(readStored(NAV_KEYS.folded, [])));
  readonly opened = signal<string[]>(stringList(readStored(NAV_KEYS.opened, [])));
  private readonly itemsOpened = signal<ReadonlySet<string>>(new Set());
  private readonly itemsClosed = signal<ReadonlySet<string>>(new Set());
  /** URL où la rubrique en cours a été repliée : elle se rouvre à la navigation suivante. */
  private readonly activeClosedAt = signal<string | null>(null);

  constructor(
    private readonly url: Signal<string>,
    private readonly active: () => Place | null,
    private readonly prefs: () => NavPrefs,
  ) {}

  isSectionOpen(id: string): boolean { return isSectionOpen(id, this.state()); }

  toggleSection(id: string): void {
    // La rubrique en cours se replie aussi, mais pour cette page seulement.
    if (id === this.active()?.sectionId) {
      this.activeClosedAt.set(this.isSectionOpen(id) ? this.url() : null);
      return;
    }
    const { opened, folded } = toggleSectionState(id, this.state());
    this.setOpened(opened);
    this.setFolded(folded);
  }

  expandAll(ids: string[]): void {
    if (this.prefs().sectionMode === 'focus') this.setOpened([...new Set([...this.opened(), ...ids])]);
    else this.setFolded(this.folded().filter((id) => !ids.includes(id)));
  }

  isFavoritesOpen(): boolean {
    return isFavoritesGroupOpen(FAVORITES_GROUP_ID, this.prefs().favBar, this.opened(), this.folded());
  }

  toggleFavorites(): void {
    const open = this.isFavoritesOpen();
    const without = (l: string[]) => l.filter((x) => x !== FAVORITES_GROUP_ID);
    if (this.prefs().favBar) this.setOpened(open ? without(this.opened()) : [...this.opened(), FAVORITES_GROUP_ID]);
    else this.setFolded(open ? [...this.folded(), FAVORITES_GROUP_ID] : without(this.folded()));
  }

  /** Dépliée d'office quand la page (ou un de ses onglets) est active ; sinon à la main. */
  isItemOpen(id: string): boolean {
    if (this.itemsClosed().has(id)) return false;
    return this.itemsOpened().has(id) || this.active()?.itemId === id;
  }

  toggleItem(id: string): void {
    const open = this.isItemOpen(id);
    const opened = new Set(this.itemsOpened());
    const closed = new Set(this.itemsClosed());
    if (open) { opened.delete(id); closed.add(id); } else { opened.add(id); closed.delete(id); }
    this.itemsOpened.set(opened);
    this.itemsClosed.set(closed);
  }

  private state(): SectionState {
    return {
      mode: this.prefs().sectionMode, opened: this.opened(), folded: this.folded(), activeSectionId: this.active()?.sectionId ?? null,
      activeClosed: this.activeClosedAt() !== null && this.activeClosedAt() === this.url(),
    };
  }

  private setOpened(list: string[]): void { this.opened.set(list); store(NAV_KEYS.opened, list); }
  private setFolded(list: string[]): void { this.folded.set(list); store(NAV_KEYS.folded, list); }
}
