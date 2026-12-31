import { PublicationStatus } from '../enums/PublicationStatus.js';
import { PublicationModel } from '../models/PublicationModel.js';
import type { PublicationDocument } from '../types/PublicationDocument.js';

export class PublicationRepository {
  latest(): Promise<PublicationDocument | null> {
    return PublicationModel.findOne().sort({ revision: -1 }).lean().exec();
  }

  latestPending(): Promise<PublicationDocument | null> {
    return PublicationModel.findOne({ status: PublicationStatus.Pending }).sort({ revision: -1 }).lean().exec();
  }

  history(limit: number): Promise<Omit<PublicationDocument, 'payload'>[]> {
    return PublicationModel.find({}, { payload: 0 }).sort({ revision: -1 }).limit(limit).lean().exec();
  }

  async create(fields: Omit<PublicationDocument, '_id'>): Promise<PublicationDocument> {
    const doc = (await PublicationModel.create(fields)).toObject();
    await PublicationModel.updateMany(
      { status: PublicationStatus.Pending, revision: { $lt: fields.revision } },
      { $set: { status: PublicationStatus.Superseded } },
    );
    return doc;
  }

  async mark(id: PublicationDocument['_id'], set: Partial<PublicationDocument>): Promise<void> {
    await PublicationModel.updateOne({ _id: id }, { $set: set, $inc: { attempts: 1 } });
  }
}
