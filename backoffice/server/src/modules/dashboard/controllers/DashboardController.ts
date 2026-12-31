import type { Request, Response } from 'express';
import { actorOf } from '../../../core/access/actorOf.js';
import type { DashboardService } from '../services/DashboardService.js';

export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  read = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.dashboard.read(actorOf(req)));
  };
}
