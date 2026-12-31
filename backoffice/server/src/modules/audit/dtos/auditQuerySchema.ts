import { z } from 'zod';
import { pagingSchema } from '../../../core/http/paging.js';

export const auditQuerySchema = pagingSchema.extend({
  actor: z.string().regex(/^[a-f\d]{24}$/).optional().catch(undefined),
  type: z.string().max(30).optional().catch(undefined),
  from: z.coerce.date().optional().catch(undefined),
  to: z.coerce.date().optional().catch(undefined),
});

export type AuditQueryDto = z.infer<typeof auditQuerySchema>;
