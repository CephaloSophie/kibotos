import { signal } from '@angular/core';
import type { ApiService } from '../../../core/api/api.service';
import type { Setting } from '../../../core/api/setting.model';
import type { ActionService } from '../../../shared/services/action.service';
import type { PublicationService } from './publication.service';

/** L'édition d'un réglage publié : lire, modifier une copie, enregistrer avec sa version. */
export class SettingEditor<T> {
  readonly setting = signal<Setting<T> | null>(null);
  readonly busy = signal(false);
  draft: T | null = null;

  constructor(
    private readonly path: string,
    private readonly api: ApiService,
    private readonly action: ActionService,
    private readonly publications: PublicationService,
  ) {
    void this.action.run(() => this.api.get<Setting<T>>(this.path)).then((r) => { if (r) this.accept(r.value); });
  }

  get changed(): boolean {
    return JSON.stringify(this.draft) !== JSON.stringify(this.setting()?.value);
  }

  reset(): void {
    this.draft = structuredClone(this.setting()?.value ?? null);
  }

  async save(): Promise<void> {
    const current = this.setting();
    if (!current || !this.draft) return;
    this.busy.set(true);
    const saved = await this.action.run(() => this.api.put<Setting<T>>(this.path, { version: current.version, value: this.draft }));
    if (saved) {
      this.accept(saved.value);
      await this.action.run(() => this.publications.announce());
    }
    this.busy.set(false);
  }

  private accept(setting: Setting<T>): void {
    this.setting.set(setting);
    this.reset();
  }
}
