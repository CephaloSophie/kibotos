import type { Request, Response } from 'express';
import { z } from 'zod';
import { idParam } from '../../../core/http/param.js';
import { versionBody } from '../../../core/http/versionBody.js';
import { validate } from '../../../core/http/validate.js';
import { actorOf } from '../../../core/access/actorOf.js';
import { offerSchema } from '../dtos/offerSchema.js';
import { OfferStatus } from '../enums/OfferStatus.js';
import type { OfferService } from '../services/OfferService.js';

const listQuery = z.object({ status: z.enum(OfferStatus).nullable().catch(null) });
const statusBody = z.object({ status: z.enum(OfferStatus, 'État inconnu') });

export class OfferController {
  constructor(private readonly offers: OfferService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    res.json({ data: await this.offers.list(validate(listQuery, req.query).status) });
  };

  read = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.offers.read(idParam(req)));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.offers.create(validate(offerSchema, req.body), actorOf(req)));
  };

  update = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.offers.update(idParam(req), validate(versionBody, req.body).version, validate(offerSchema, req.body), actorOf(req)));
  };

  setStatus = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.offers.setStatus(idParam(req), validate(statusBody, req.body).status, actorOf(req)));
  };

  duplicate = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.offers.duplicate(idParam(req), actorOf(req)));
  };
}
