import { StaffSessionModel } from '../models/StaffSessionModel.js';
import type { StaffSessionDocument } from '../types/StaffSessionDocument.js';

export class StaffSessionRepository {
  async create(fields: Omit<StaffSessionDocument, '_id'>): Promise<void> {
    await StaffSessionModel.create(fields);
  }

  findLive(tokenHash: string): Promise<StaffSessionDocument | null> {
    return StaffSessionModel.findOne({ tokenHash, expiresAt: { $gt: new Date() } }).lean().exec();
  }

  async touch(id: StaffSessionDocument['_id'], lastSeenAt: Date, expiresAt: Date): Promise<void> {
    await StaffSessionModel.updateOne({ _id: id }, { $set: { lastSeenAt, expiresAt } });
  }

  async remove(tokenHash: string): Promise<void> {
    await StaffSessionModel.deleteOne({ tokenHash });
  }

  async removeAllOf(staffId: string, exceptHash: string | null = null): Promise<void> {
    await StaffSessionModel.deleteMany({ staffId, ...(exceptHash ? { tokenHash: { $ne: exceptHash } } : {}) });
  }
}
