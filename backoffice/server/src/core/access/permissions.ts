import { Permission } from './Permission.js';
import { StaffRole } from './StaffRole.js';

const RANK: Record<StaffRole, number> = { [StaffRole.Editor]: 1, [StaffRole.Admin]: 2, [StaffRole.SuperAdmin]: 3 };

export const ROLE_LABELS: Record<StaffRole, string> = {
  [StaffRole.Editor]: 'Contributeur',
  [StaffRole.Admin]: 'Administrateur',
  [StaffRole.SuperAdmin]: 'Super administrateur',
};

/** Permission → rôle minimal. Chaque rôle a les droits de ceux d'en dessous. */
const REQUIRED: Record<Permission, StaffRole> = {
  [Permission.CatalogEdit]: StaffRole.Editor,
  [Permission.ReviewDecide]: StaffRole.Admin,
  [Permission.AuditReadAll]: StaffRole.Admin,
  [Permission.CategoryManage]: StaffRole.SuperAdmin,
  [Permission.PlayerManage]: StaffRole.SuperAdmin,
  [Permission.EconomyManage]: StaffRole.SuperAdmin,
  [Permission.PaymentsManage]: StaffRole.SuperAdmin,
  [Permission.StaffManage]: StaffRole.SuperAdmin,
};

export const can = (role: StaffRole, permission: Permission): boolean => RANK[role] >= RANK[REQUIRED[permission]];

export const permissionsOf = (role: StaffRole): Permission[] => Object.values(Permission).filter((p) => can(role, p));

/** Qui valide l'envoi d'un auteur : un rang au-dessus, administrateur au moins ; une catégorie, un super administrateur. */
export function canReview(reviewer: StaffRole, submitter: StaffRole, type: 'series' | 'category'): boolean {
  if (type === 'category') return reviewer === StaffRole.SuperAdmin;
  return RANK[reviewer] >= RANK[StaffRole.Admin] && RANK[reviewer] > RANK[submitter];
}
