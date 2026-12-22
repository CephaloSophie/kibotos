import type { Types } from 'mongoose';
import type { StaffRole } from '../../../core/access/StaffRole.js';
import type { StaffStatus } from '../enums/StaffStatus.js';

export interface StaffDocument {
  _id: Types.ObjectId;
  username: string;
  displayName: string;
  email?: string;
  passwordHash: string;
  role: StaffRole;
  status: StaffStatus;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}
