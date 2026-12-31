import type { Request, RequestHandler, Response } from 'express';
import { asyncRoute } from '../../../core/http/asyncRoute.js';
import { actorOf } from '../../../core/access/actorOf.js';
import type { KibotosClient } from '../../kibotos/services/KibotosClient.js';

const READ_MS = 15_000;
const IMPORT_MS = 30 * 60_000;

/** Relaie vers Kibôtos : le catalogue et ses règles restent chez lui. */
export class CatalogController {
  constructor(private readonly kibotos: KibotosClient) {}

  readonly relay: RequestHandler = this.forward(READ_MS);
  readonly relayLong: RequestHandler = this.forward(IMPORT_MS);

  private forward(timeoutMs: number): RequestHandler {
    return asyncRoute((req: Request, res: Response) => this.kibotos.forward(req, res, req.path, actorOf(req), { timeoutMs }));
  }
}
