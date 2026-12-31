import type { Permission } from '../../../core/access/Permission.js';
import type { StaffRole } from '../../../core/access/StaffRole.js';
import type { StaffStatus } from '../enums/StaffStatus.js';

/** Un membre tel que l'interface le lit : jamais l'empreinte du mot de passe. */
export interface StaffView {
  readonly _id: string;
  readonly username: string;
  readonly displayName: string;
  readonly email: string | null;
  readonly role: StaffRole;
  readonly roleLabel: string;
  readonly status: StaffStatus;
  readonly permissions: Permission[];
  readonly createdAt: Date;
  readonly lastLoginAt: Date | null;
}
