import type { FilterQuery } from 'mongoose';
import { COUNT_MAX, type Paging } from '../../../core/http/paging.js';
import { AuditLogModel } from '../models/AuditLogModel.js';
import type { AuditLogDocument } from '../types/AuditLogDocument.js';

export class AuditLogRepository {
  async insert(line: Omit<AuditLogDocument, '_id'>): Promise<void> {
    await AuditLogModel.create(line);
  }

  async page(filter: FilterQuery<AuditLogDocument>, { page, limit }: Paging): Promise<{ rows: AuditLogDocument[]; total: number }> {
    const [rows, total] = await Promise.all([
      AuditLogModel.find(filter).sort({ at: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean().exec(),
      AuditLogModel.countDocuments(filter, { limit: COUNT_MAX }).exec(),
    ]);
    return { rows, total };
  }
}
