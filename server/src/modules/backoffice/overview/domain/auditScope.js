import { can } from '../../../auth/domain/roles.js';

/** Un contributeur ne lit que ses propres actions ; un administrateur, tout. */
export const auditScope = (user) => (can(user, 'audit.readAll') ? {} : { 'actor._id': user._id });
