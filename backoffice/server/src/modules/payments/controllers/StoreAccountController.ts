import type { Request, Response } from 'express';
import { AppError } from '../../../core/errors/AppError.js';
import { validate } from '../../../core/http/validate.js';
import { actorOf } from '../../../core/access/actorOf.js';
import { storeAccountSchema } from '../dtos/storeAccountSchema.js';
import { StoreProvider } from '../enums/StoreProvider.js';
import type { StoreAccountService } from '../services/StoreAccountService.js';

export class StoreAccountController {
  constructor(private readonly accounts: StoreAccountService) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.accounts.list());
  };

  save = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.accounts.save(this.provider(req), validate(storeAccountSchema, req.body), actorOf(req)));
  };

  check = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.accounts.check(this.provider(req), actorOf(req)));
  };

  private provider(req: Request): StoreProvider {
    const found = Object.values(StoreProvider).find((p) => p === req.params['provider']);
    if (!found) throw new AppError(404, 'Store inconnu');
    return found;
  }
}
