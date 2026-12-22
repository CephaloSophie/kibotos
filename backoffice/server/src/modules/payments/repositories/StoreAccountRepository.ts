import type { StoreProvider } from '../enums/StoreProvider.js';
import { StoreAccountModel } from '../models/StoreAccountModel.js';
import type { StoreAccountDocument } from '../types/StoreAccountDocument.js';
import type { StoreCheck } from '../types/StoreCheck.js';

export class StoreAccountRepository {
  find(provider: StoreProvider): Promise<StoreAccountDocument | null> {
    return StoreAccountModel.findById(provider).lean().exec();
  }

  /** Faux si quelqu'un a enregistré entre-temps. */
  async save(doc: StoreAccountDocument, expected: number): Promise<boolean> {
    if (expected === 0) {
      try {
        await StoreAccountModel.create(doc);
        return true;
      } catch (err) {
        if ((err as { code?: number }).code === 11000) return false;
        throw err;
      }
    }
    const { _id, ...set } = doc;
    return (await StoreAccountModel.updateOne({ _id, version: expected }, { $set: set })).matchedCount === 1;
  }

  /** Sans effet si le compte a changé pendant le test : le résultat ne parlerait plus de lui. */
  async saveCheck(provider: StoreProvider, version: number, lastCheck: StoreCheck): Promise<boolean> {
    return (await StoreAccountModel.updateOne({ _id: provider, version }, { $set: { lastCheck } })).matchedCount === 1;
  }
}
