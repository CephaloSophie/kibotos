import { StaffRole } from '../../../core/access/StaffRole.js';
import { StaffStatus } from '../enums/StaffStatus.js';
import { StaffModel } from '../models/StaffModel.js';
import type { StaffDocument } from '../types/StaffDocument.js';

/** L'équipe compte quelques dizaines de personnes : la liste tient en une lecture bornée. */
const TEAM_MAX = 500;

export class StaffRepository {
  list(): Promise<StaffDocument[]> {
    return StaffModel.find().sort({ status: 1, role: -1, displayName: 1 }).limit(TEAM_MAX).lean().exec();
  }

  findById(id: string): Promise<StaffDocument | null> {
    return StaffModel.findById(id).lean().exec();
  }

  findByUsername(username: string): Promise<StaffDocument | null> {
    return StaffModel.findOne({ username }).lean().exec();
  }

  listActiveByRoles(roles: StaffRole[]): Promise<StaffDocument[]> {
    return StaffModel.find({ status: StaffStatus.Active, role: { $in: roles } }).sort({ displayName: 1 }).limit(TEAM_MAX).lean().exec();
  }

  countActiveSuperAdmins(exceptId: string): Promise<number> {
    return StaffModel.countDocuments({ status: StaffStatus.Active, role: StaffRole.SuperAdmin, _id: { $ne: exceptId } }).exec();
  }

  async create(fields: Partial<StaffDocument>): Promise<StaffDocument> {
    return (await StaffModel.create(fields)).toObject();
  }

  update(id: string, set: Partial<StaffDocument>, unset: Record<string, ''> = {}): Promise<StaffDocument | null> {
    return StaffModel.findByIdAndUpdate(id, { $set: set, $unset: unset }, { returnDocument: 'after', lean: true }).exec() as Promise<StaffDocument | null>;
  }
}
