import type { Page } from '../../../core/http/Page.js';
import { toPage } from '../../../core/http/paging.js';
import { can } from '../../../core/access/permissions.js';
import { Permission } from '../../../core/access/Permission.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { AuditQueryDto } from '../dtos/auditQuerySchema.js';
import type { AuditAction } from '../enums/AuditAction.js';
import type { AuditLogRepository } from '../repositories/AuditLogRepository.js';
import type { AuditChange } from '../types/AuditChange.js';
import type { AuditLogDocument } from '../types/AuditLogDocument.js';
import type { AuditTarget } from '../types/AuditTarget.js';

const SYSTEM = { _id: null, username: 'systeme', displayName: 'Système', role: 'system' };

/**
 * Journal du back-office : équipe, réglages, boutique, intégrations. Celui du
 * catalogue et des joueurs reste chez Kibôtos, qui l'écrit lui-même.
 */
export class AuditService {
  constructor(private readonly logs: AuditLogRepository) {}

  async record(actor: Actor | null, action: AuditAction, target: AuditTarget, extra: { changes?: AuditChange[]; meta?: Record<string, unknown> } = {}): Promise<void> {
    await this.logs.insert({
      at: new Date(), actor: actor ? { ...actor } : SYSTEM, action, target, changes: extra.changes ?? [], meta: extra.meta ?? null,
    });
  }

  /** Un contributeur ne lit que ses propres actions. */
  async page(query: AuditQueryDto, reader: Actor): Promise<Page<AuditLogDocument>> {
    const own = can(reader.role, Permission.AuditReadAll) ? query.actor : reader._id;
    const { rows, total } = await this.logs.page({
      ...(own ? { 'actor._id': own } : {}),
      ...(query.type ? { 'target.type': query.type } : {}),
      ...(query.from || query.to ? { at: { ...(query.from ? { $gte: query.from } : {}), ...(query.to ? { $lte: query.to } : {}) } } : {}),
    }, query);
    return toPage(rows, total, query);
  }
}
