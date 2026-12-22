import type { FilterQuery } from 'mongoose';
import { OfferStatus } from '../enums/OfferStatus.js';
import { OfferModel } from '../models/OfferModel.js';
import type { OfferDocument } from '../types/OfferDocument.js';

export class OfferRepository {
  list(status: OfferStatus | null, limit: number): Promise<OfferDocument[]> {
    const filter: FilterQuery<OfferDocument> = status ? { status } : { status: { $ne: OfferStatus.Archived } };
    return OfferModel.find(filter).sort({ order: 1, _id: 1 }).limit(limit).lean().exec();
  }

  countActive(exceptId?: string): Promise<number> {
    return OfferModel.countDocuments({ status: OfferStatus.Active, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }).exec();
  }

  findById(id: string): Promise<OfferDocument | null> {
    return OfferModel.findById(id).lean().exec();
  }

  async create(fields: Partial<OfferDocument>): Promise<OfferDocument> {
    return (await OfferModel.create(fields)).toObject();
  }

  /** `null` si quelqu'un a enregistré depuis la version `expected`. */
  update(id: string, expected: number, set: Partial<OfferDocument>): Promise<OfferDocument | null> {
    return OfferModel.findOneAndUpdate({ _id: id, version: expected }, { $set: set, $inc: { version: 1 } }, { returnDocument: 'after', lean: true }).exec() as Promise<OfferDocument | null>;
  }
}
