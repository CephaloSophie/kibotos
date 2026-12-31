import type { Request, Response } from 'express';
import { z } from 'zod';
import { validate } from '../../../core/http/validate.js';
import { actorOf } from '../../../core/access/actorOf.js';
import type { PublishedSetting } from '../services/PublishedSetting.js';

/** Lire et enregistrer un réglage publié : la même chose pour chaque sujet, seul le contrôle change. */
export class SettingController<S extends z.ZodType<object>> {
  private readonly body;

  constructor(private readonly setting: PublishedSetting<z.infer<S>>, schema: S) {
    this.body = z.object({ version: z.number().int().min(0), value: schema });
  }

  read = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.setting.read());
  };

  save = async (req: Request, res: Response): Promise<void> => {
    const { value, version } = validate(this.body, req.body) as { value: z.infer<S>; version: number };
    res.json(await this.setting.save(value, version, actorOf(req)));
  };
}
