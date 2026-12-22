import type { StaffRole } from './StaffRole.js';

/** La signature d'un membre de l'équipe, figée à côté de ce qu'il a fait. */
export interface Actor {
  readonly _id: string;
  readonly username: string;
  readonly displayName: string;
  readonly role: StaffRole;
}
