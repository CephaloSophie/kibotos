import type { Types } from 'mongoose';
import type { AuditAction } from '../enums/AuditAction.js';
import type { AuditChange } from './AuditChange.js';
import type { AuditTarget } from './AuditTarget.js';

export interface AuditLogDocument {
  _id: Types.ObjectId;
  at: Date;
  actor: { _id: string | null; username: string; displayName: string; role: string };
  action: AuditAction;
  target: AuditTarget;
  changes: AuditChange[];
  meta: Record<string, unknown> | null;
}
