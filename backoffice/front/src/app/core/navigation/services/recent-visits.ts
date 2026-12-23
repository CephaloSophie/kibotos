import { signal } from '@angular/core';
import { NAV_KEYS, readStored, store } from './nav-storage';

export interface RecentVisit { id: string; at: number }

const RECENT_MAX = 12;

/** Les dernières pages ouvertes, la plus récente d'abord. */
export class RecentVisits {
  readonly list;

  constructor(private readonly isKnown: (id: string) => boolean) {
    this.list = signal<RecentVisit[]>(this.clean(readStored(NAV_KEYS.recent, [])));
  }

  remember(id: string): void {
    this.save([{ id, at: Date.now() }, ...this.list().filter((r) => r.id !== id)].slice(0, RECENT_MAX));
  }

  clear(): void { this.save([]); }

  private save(next: RecentVisit[]): void {
    this.list.set(next);
    store(NAV_KEYS.recent, next);
  }

  private clean(raw: unknown): RecentVisit[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((r): r is RecentVisit => !!r && typeof r.id === 'string' && typeof r.at === 'number' && this.isKnown(r.id))
      .slice(0, RECENT_MAX);
  }
}
