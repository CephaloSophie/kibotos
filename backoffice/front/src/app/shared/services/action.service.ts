import { Injectable, computed, inject, signal } from '@angular/core';
import { DialogService } from './dialog.service';

/** Une action de page : elle réussit et le dit, ou elle échoue et explique. */
@Injectable({ providedIn: 'root' })
export class ActionService {
  private readonly dialog = inject(DialogService);
  private readonly count = signal(0);
  /** Une demande est en route : une liste vide n'est peut-être pas encore remplie. */
  readonly running = computed(() => this.count() > 0);

  /** Rend `null` si l'action a échoué : la fenêtre d'erreur a déjà parlé. */
  async run<T>(task: () => Promise<T>, done?: string): Promise<{ value: T } | null> {
    this.count.update((n) => n + 1);
    try {
      const value = await task();
      if (done) this.dialog.toast(done);
      return { value };
    } catch (err) {
      void this.dialog.error('Action impossible', err);
      return null;
    } finally {
      this.count.update((n) => n - 1);
    }
  }
}
