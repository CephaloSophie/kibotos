import type { Request, Response } from 'express';
import { validate } from '../../../core/http/validate.js';
import { actorOf } from '../../../core/access/actorOf.js';
import type { KibotosClient } from '../../kibotos/services/KibotosClient.js';
import { auditQuerySchema } from '../dtos/auditQuerySchema.js';
import type { AuditService } from '../services/AuditService.js';

/** Deux journaux côte à côte, jamais fusionnés : chacun est écrit par celui qui a fait l'action. */
export class AuditController {
  constructor(private readonly audit: AuditService, private readonly kibotos: KibotosClient) {}

  list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.audit.page(validate(auditQuerySchema, req.query), actorOf(req)));
  };

  listKibotos = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.kibotos.get('/audit', actorOf(req), req.query));
  };
}
