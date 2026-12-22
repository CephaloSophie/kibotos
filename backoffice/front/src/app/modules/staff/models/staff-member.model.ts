import type { StaffRole } from '../enums/staff-role.enum';

export interface StaffMember {
  readonly _id: string;
  readonly username: string;
  readonly displayName: string;
  readonly email: string | null;
  readonly role: StaffRole;
  readonly roleLabel: string;
  readonly status: 'active' | 'disabled';
  readonly lastLoginAt: string | null;
}

export interface StaffDraft {
  username: string;
  displayName: string;
  email: string;
  role: StaffRole;
  password: string;
  active: boolean;
}
