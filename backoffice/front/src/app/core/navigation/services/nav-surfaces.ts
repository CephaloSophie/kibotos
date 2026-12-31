import { computed, signal } from '@angular/core';

/** Surfaces flottantes : une seule ouverte à la fois. */
export type NavSurface = 'mega' | 'create' | 'help' | 'manager' | 'search' | null;

export class NavSurfaces {
  readonly current = signal<NavSurface>(null);
  readonly megaOpen = computed(() => this.current() === 'mega');
  readonly createOpen = computed(() => this.current() === 'create');
  readonly helpOpen = computed(() => this.current() === 'help');
  readonly managerOpen = computed(() => this.current() === 'manager');
  readonly searchOpen = computed(() => this.current() === 'search');
  /** Demande d'ouverture de la recherche : texte de départ (« @competitions ») + compteur. */
  readonly searchRequest = signal<{ seq: number; seed: string }>({ seq: 0, seed: '' });
  /** Rubrique à mettre en évidence dans le méga-menu (ouvert depuis le fil d'Ariane). */
  readonly megaSection = signal<string | null>(null);
  /** Tiroir du menu (< 1 024 px). */
  readonly drawerOpen = signal(false);

  open(surface: NavSurface): void { this.current.set(surface); }
  close(surface?: NavSurface): void { if (!surface || this.current() === surface) this.current.set(null); }
  toggle(surface: Exclude<NavSurface, null>): void { this.current.set(this.current() === surface ? null : surface); }

  openSearch(seed: string): void {
    this.current.set('search');
    this.searchRequest.update((r) => ({ seq: r.seq + 1, seed }));
  }

  openMega(sectionId: string | null): void {
    this.megaSection.set(sectionId);
    this.current.set('mega');
  }

  /** On change de page : tiroir et menus se ferment, sauf l'aide et la gestion des favoris. */
  pageChanged(): void {
    this.drawerOpen.set(false);
    if (this.current() !== 'help' && this.current() !== 'manager') this.current.set(null);
  }
}
