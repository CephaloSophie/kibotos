import type { StoreEnvironment } from '../enums/StoreEnvironment.js';
import type { StoreCheck } from './StoreCheck.js';
import type { StoreCredentials } from './StoreCredentials.js';

/** Ce qu'on demande à un store : dire si la clé ouvre bien le compte. */
export interface StoreGateway {
  /** Contrôle la clé collée ; rend la clé à garder, et l'émetteur si elle le porte. */
  parseKey(raw: string): { privateKey: string; issuer?: string };
  check(credentials: StoreCredentials, environment: StoreEnvironment): Promise<StoreCheck>;
}
