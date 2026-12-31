import { signal } from '@angular/core';
import type { DialogService } from '../../../shared/services/dialog.service';
import { FAVORITES_MAX, insertFavorite, moveFavorite, removeFavorite, sanitizeFavorites, toggleFavorite } from '../domain/nav-prefs';
import type { NavEntry } from '../domain/nav-types';
import { chipLabel } from '../domain/nav-views';
import { NAV_KEYS, readStored, store } from './nav-storage';

/** Les favoris, dans l'ordre choisi. Un retrait propose « Annuler ». */
export class FavoritePages {
  readonly list;

  constructor(private readonly byId: ReadonlyMap<string, NavEntry>, private readonly dialog: DialogService) {
    this.list = signal<string[]>(sanitizeFavorites(readStored(NAV_KEYS.favorites, []), byId.keys()));
  }

  has(id: string): boolean { return this.list().includes(id); }

  set(list: string[]): void {
    const next = sanitizeFavorites(list, this.byId.keys());
    this.list.set(next);
    store(NAV_KEYS.favorites, next);
  }

  toggle(id: string): void {
    const entry = this.byId.get(id);
    if (!entry) return;
    if (this.has(id)) { this.remove(id); return; }
    if (this.list().length >= FAVORITES_MAX) {
      this.dialog.toast(`${FAVORITES_MAX} favoris au plus : retirez-en un d'abord.`, 'warning');
      return;
    }
    this.set(toggleFavorite(this.list(), id));
    this.dialog.toast(`« ${chipLabel(entry)} » ajouté aux favoris`, 'success', 2500);
  }

  remove(id: string): void {
    const entry = this.byId.get(id);
    const { list, index } = removeFavorite(this.list(), id);
    if (index < 0) return;
    this.set(list);
    this.dialog.toast(`« ${entry ? chipLabel(entry) : id} » retiré des favoris`, 'info', 5000, {
      label: 'Annuler',
      run: () => this.set(insertFavorite(this.list(), id, index)),
    });
  }

  move(id: string, toIndex: number): void { this.set(moveFavorite(this.list(), id, toIndex)); }
}
