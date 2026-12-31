import type { Request, Response } from 'express';
import { z } from 'zod';
import { idParam } from '../../../core/http/param.js';
import { validate } from '../../../core/http/validate.js';
import { actorOf } from '../../../core/access/actorOf.js';
import { createStaffSchema } from '../dtos/createStaffSchema.js';
import { passwordSchema } from '../dtos/passwordSchema.js';
import { updateStaffSchema } from '../dtos/updateStaffSchema.js';
import type { StaffService } from '../services/StaffService.js';

export class StaffController {
  constructor(private readonly staff: StaffService) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    res.json({ data: await this.staff.list() });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.staff.create(validate(createStaffSchema, req.body), actorOf(req)));
  };

  update = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.staff.update(idParam(req), validate(updateStaffSchema, req.body), actorOf(req)));
  };

  setPassword = async (req: Request, res: Response): Promise<void> => {
    const { password } = validate(z.object({ password: passwordSchema }), req.body);
    await this.staff.setPassword(idParam(req), password, actorOf(req));
    res.json({ ok: true });
  };
}
