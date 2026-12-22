import type { Permission } from './permission.enum';

/** Le membre connecté, tel que le serveur le décrit. */
export interface StaffSession {
  readonly _id: string;
  readonly username: string;
  readonly displayName: string;
  readonly email: string | null;
  readonly role: string;
  readonly roleLabel: string;
  readonly permissions: Permission[];
}
