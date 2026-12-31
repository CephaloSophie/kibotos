import { AppError } from '../errors/AppError.js';
import { SettingModel } from './SettingModel.js';
import type { VersionedSetting } from './VersionedSetting.js';

/** Lit et écrit un sujet de réglages. */
export class SettingsStore<T> {
  constructor(private readonly id: string, private readonly fallback: () => T | Promise<T>) {}

  async read(): Promise<VersionedSetting<T>> {
    const doc = await SettingModel.findById(this.id).lean();
    if (!doc) return { value: await this.fallback(), version: 0, updatedAt: null, updatedBy: null };
    return { value: doc.value as T, version: doc.version, updatedAt: doc.updatedAt, updatedBy: doc.updatedBy };
  }

  async exists(): Promise<boolean> {
    return (await SettingModel.exists({ _id: this.id })) !== null;
  }

  /** `expected` : la version que l'auteur avait sous les yeux. */
  async write(value: T, expected: number, by: string): Promise<VersionedSetting<T>> {
    const next = { value, version: expected + 1, updatedAt: new Date(), updatedBy: by };
    if (expected === 0) {
      try {
        await SettingModel.create({ _id: this.id, ...next });
        return next;
      } catch (err) {
        if ((err as { code?: number }).code === 11000) throw this.conflict();
        throw err;
      }
    }
    const { matchedCount } = await SettingModel.updateOne({ _id: this.id, version: expected }, { $set: next });
    if (!matchedCount) throw this.conflict();
    return next;
  }

  private conflict(): AppError {
    return new AppError(409, 'Quelqu\'un vient de modifier ces réglages : rechargez la page avant d\'enregistrer', 'version-depassee');
  }
}
