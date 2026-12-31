import type { SettingsStore } from '../../../core/settings/SettingsStore.js';
import type { VersionedSetting } from '../../../core/settings/VersionedSetting.js';
import type { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import { diffOf } from '../../audit/services/diffOf.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { PublicationSection } from '../types/PublicationSection.js';
import type { PublicationService } from './PublicationService.js';

/** Un réglage publié : lu, enregistré avec sa version, journalisé, puis envoyé à Kibôtos. */
export abstract class PublishedSetting<T extends object> implements PublicationSection {
  abstract readonly key: string;
  protected abstract readonly action: AuditAction;
  protected abstract readonly label: string;

  constructor(
    protected readonly store: SettingsStore<T>,
    private readonly audit: AuditService,
    private readonly publications: PublicationService,
  ) {}

  read(): Promise<VersionedSetting<T>> {
    return this.store.read();
  }

  async save(value: T, version: number, by: Actor): Promise<VersionedSetting<T>> {
    const before = await this.store.read();
    const after = await this.store.write(value, version, by.username);
    const changes = diffOf(before.value, value, Object.keys(value) as (keyof T & string)[]);
    await this.audit.record(by, this.action, { type: 'settings', id: this.key, label: this.label }, { changes });
    await this.publications.publish(by);
    return after;
  }

  started(): Promise<boolean> {
    return this.store.exists();
  }

  async build(): Promise<unknown> {
    return (await this.store.read()).value;
  }
}
