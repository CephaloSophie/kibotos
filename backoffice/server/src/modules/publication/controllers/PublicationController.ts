import type { Request, Response } from 'express';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import { actorOf } from '../../../core/access/actorOf.js';
import type { PublicationService } from '../services/PublicationService.js';

export class PublicationController {
  constructor(private readonly publications: PublicationService, private readonly audit: AuditService) {}

  read = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.publications.view());
  };

  send = async (req: Request, res: Response): Promise<void> => {
    const actor = actorOf(req);
    const view = await this.publications.publish(actor);
    await this.audit.record(actor, AuditAction.PublicationSend, { type: 'publication', id: null, label: `Révision ${view.revision}` });
    res.json(view);
  };
}
