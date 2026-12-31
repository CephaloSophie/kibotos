import type { Request, Response } from 'express';
import { idParam } from '../../../core/http/param.js';
import { versionBody } from '../../../core/http/versionBody.js';
import { validate } from '../../../core/http/validate.js';
import { actorOf } from '../../../core/access/actorOf.js';
import { binderModelSchema } from '../dtos/binderModelSchema.js';
import type { BinderModelService } from '../services/BinderModelService.js';

export class BinderModelController {
  constructor(private readonly models: BinderModelService) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    res.json({ data: await this.models.list() });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.models.create(validate(binderModelSchema, req.body), actorOf(req)));
  };

  update = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.models.update(idParam(req), validate(versionBody, req.body).version, validate(binderModelSchema, req.body), actorOf(req)));
  };
}
