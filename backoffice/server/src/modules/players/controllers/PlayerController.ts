import type { Request, Response } from 'express';
import { idParam } from '../../../core/http/param.js';
import { actorOf } from '../../../core/access/actorOf.js';
import type { KibotosClient } from '../../kibotos/services/KibotosClient.js';

/** Joueurs : Kibôtos contrôle, écrit et journalise ; on ne fait que lui demander. */
export class PlayerController {
  constructor(private readonly kibotos: KibotosClient) {}

  list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.kibotos.get('/players', actorOf(req), req.query));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.kibotos.send('POST', '/players', actorOf(req), req.body));
  };

  read = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.kibotos.get(`/players/${idParam(req)}`, actorOf(req)));
  };

  update = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.kibotos.send('PATCH', `/players/${idParam(req)}`, actorOf(req), req.body));
  };

  setPassword = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.kibotos.send('POST', `/players/${idParam(req)}/password`, actorOf(req), req.body));
  };

  grant = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.kibotos.send('POST', `/players/${idParam(req)}/grants`, actorOf(req), req.body));
  };

  operations = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.kibotos.get(`/players/${idParam(req)}/operations`, actorOf(req), req.query));
  };
}
