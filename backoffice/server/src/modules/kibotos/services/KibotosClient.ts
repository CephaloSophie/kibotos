import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import type { Request, Response } from 'express';
import { AppError } from '../../../core/errors/AppError.js';
import { StaffRole } from '../../../core/access/StaffRole.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { EconomyState } from '../types/EconomyState.js';
import type { ForwardOptions } from '../types/ForwardOptions.js';

const TIMEOUT_MS = 10_000;
const PASSED_BACK = ['content-type', 'content-length', 'cache-control', 'last-modified', 'etag'];

/** Auteur des appels sans personne derrière : l'envoi des réglages, au démarrage et en tâche de fond. */
export const SYSTEM_ACTOR: Actor = { _id: '0'.repeat(24), username: 'back-office', displayName: 'Back-office', role: StaffRole.SuperAdmin };

/** Le canal de service de Kibôtos : la seule porte vers son catalogue et ses joueurs. */
export class KibotosClient {
  constructor(private readonly baseUrl: string, private readonly key: string) {}

  async get<T = unknown>(path: string, actor: Actor, query: Request['query'] = {}): Promise<T> {
    const url = path + this.queryString(query);
    try {
      return await this.json<T>('GET', url, actor);
    } catch (err) {
      // Une lecture se refait sans risque : une fois, après une coupure.
      if (err instanceof AppError && err.code === 'kibotos-injoignable') return this.json<T>('GET', url, actor);
      throw err;
    }
  }

  send<T = unknown>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, actor: Actor, body: unknown = {}): Promise<T> {
    return this.json<T>(method, path, actor, body);
  }

  economyState(): Promise<EconomyState> {
    return this.get<EconomyState>('/economy', SYSTEM_ACTOR);
  }

  /** Relaie une requête telle quelle, corps en flux : un import ne passe jamais en mémoire ici. */
  async forward(req: Request, res: Response, path: string, actor: Actor, { timeoutMs }: ForwardOptions): Promise<void> {
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD' && (Number(req.headers['content-length']) > 0 || !!req.headers['transfer-encoding']);
    const answer = await this.call(`${this.baseUrl}/service${path}${this.queryString(req.query)}`, {
      method: req.method,
      headers: { ...this.headers(actor), ...(hasBody ? { 'content-type': req.headers['content-type'] ?? 'application/json' } : {}) },
      ...(hasBody ? { body: Readable.toWeb(req) as unknown as BodyInit, duplex: 'half' } : {}),
    } as RequestInit, timeoutMs);
    this.relay(answer, res);
  }

  /** Un visuel du catalogue, pour les vignettes. */
  async image(path: string, res: Response): Promise<void> {
    const answer = await this.call(`${this.baseUrl}/images${path}`, { headers: { 'x-kibotos-service-key': this.key } }, TIMEOUT_MS);
    if (!answer.ok) { res.status(answer.status).end(); return; }
    this.relay(answer, res);
  }

  private relay(answer: globalThis.Response, res: Response): void {
    if (answer.status === 401) throw this.keyRefused();
    res.status(answer.status);
    for (const name of PASSED_BACK) {
      const value = answer.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    if (!answer.body) { res.end(); return; }
    Readable.fromWeb(answer.body as ReadableStream).on('error', () => res.destroy()).pipe(res);
  }

  private async json<T>(method: string, path: string, actor: Actor, body?: unknown): Promise<T> {
    const answer = await this.call(`${this.baseUrl}/service${path}`, {
      method,
      headers: { ...this.headers(actor), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }, TIMEOUT_MS);
    if (answer.status === 401) throw this.keyRefused();
    const data = await answer.json().catch(() => ({})) as { error?: string; code?: string };
    if (!answer.ok) throw new AppError(answer.status >= 500 ? 502 : answer.status, data.error ?? 'Kibôtos a refusé la demande', data.code ?? null);
    return data as T;
  }

  private async call(url: string, init: RequestInit, timeoutMs: number): Promise<globalThis.Response> {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    } catch (err) {
      if ((err as Error).name === 'TimeoutError') throw new AppError(504, 'Kibôtos met trop de temps à répondre', 'kibotos-lent');
      throw new AppError(503, 'Kibôtos ne répond pas : vérifiez qu\'il tourne et que son canal est ouvert', 'kibotos-injoignable');
    }
  }

  private headers(actor: Actor): Record<string, string> {
    const { _id, username, displayName, role } = actor;
    return {
      'x-kibotos-service-key': this.key,
      'x-kibotos-actor': Buffer.from(JSON.stringify({ _id, username, displayName, role })).toString('base64url'),
    };
  }

  private queryString(query: Request['query']): string {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (typeof v === 'string' && v !== '') params.set(k, v);
    const text = params.toString();
    return text ? `?${text}` : '';
  }

  private keyRefused(): AppError {
    return new AppError(502, 'Kibôtos refuse la clé de service : KIBOTOS_SERVICE_KEY doit être la même des deux côtés', 'cle-service');
  }
}
