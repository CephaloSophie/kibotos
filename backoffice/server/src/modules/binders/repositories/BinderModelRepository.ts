import { BinderModelModel } from '../models/BinderModelModel.js';
import type { BinderModelDocument } from '../types/BinderModelDocument.js';

export class BinderModelRepository {
  list(): Promise<BinderModelDocument[]> {
    return BinderModelModel.find().sort({ status: 1, order: 1, _id: 1 }).lean().exec();
  }

  count(): Promise<number> {
    return BinderModelModel.estimatedDocumentCount().exec();
  }

  findById(id: string): Promise<BinderModelDocument | null> {
    return BinderModelModel.findById(id).lean().exec();
  }

  async create(fields: Partial<BinderModelDocument>): Promise<BinderModelDocument> {
    return (await BinderModelModel.create(fields)).toObject();
  }

  /** `null` si quelqu'un a enregistré depuis la version `expected`. */
  update(id: string, expected: number, set: Partial<BinderModelDocument>): Promise<BinderModelDocument | null> {
    return BinderModelModel.findOneAndUpdate({ _id: id, version: expected }, { $set: set, $inc: { version: 1 } }, { returnDocument: 'after', lean: true }).exec() as Promise<BinderModelDocument | null>;
  }
}
