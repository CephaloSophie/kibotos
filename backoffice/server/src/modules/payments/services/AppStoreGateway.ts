import { createPrivateKey } from 'node:crypto';
import { AppError } from '../../../core/errors/AppError.js';
import { StoreEnvironment } from '../enums/StoreEnvironment.js';
import type { StoreCheck } from '../types/StoreCheck.js';
import type { StoreCredentials } from '../types/StoreCredentials.js';
import type { StoreGateway } from '../types/StoreGateway.js';
import { signJwt } from './signJwt.js';

const HOSTS: Record<StoreEnvironment, string> = {
  [StoreEnvironment.Production]: 'https://api.storekit.itunes.apple.com',
  [StoreEnvironment.Sandbox]: 'https://api.storekit-sandbox.itunes.apple.com',
};
const TIMEOUT_MS = 10_000;

export class AppStoreGateway implements StoreGateway {
  /** Le fichier .p8 téléchargé d'App Store Connect. */
  parseKey(raw: string): { privateKey: string } {
    try {
      const privateKey = raw.trim();
      if (createPrivateKey(privateKey).asymmetricKeyType !== 'ec') throw new Error('type');
      return { privateKey };
    } catch {
      throw new AppError(400, 'Collez le contenu complet du fichier .p8 d\'Apple');
    }
  }

  async check({ appIdentifier, issuer, keyId, privateKey }: StoreCredentials, environment: StoreEnvironment): Promise<StoreCheck> {
    const at = new Date();
    try {
      const now = Math.floor(at.getTime() / 1000);
      const token = signJwt('ES256', privateKey, { iss: issuer, iat: now, exp: now + 600, aud: 'appstoreconnect-v1', bid: appIdentifier }, { kid: keyId });
      // Une transaction qui n'existe pas : Apple refuse d'abord un mauvais jeton (401), sinon répond qu'elle est inconnue.
      const answer = await fetch(`${HOSTS[environment]}/inApps/v1/transactions/0`, {
        headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (answer.status === 401) return { ok: false, message: 'Apple refuse cette clé : vérifiez l\'émetteur, la clé et l\'identifiant de l\'application', at };
      if (answer.status >= 500) return { ok: false, message: 'L\'App Store ne répond pas', at };
      return { ok: true, message: 'Compte App Store relié', at };
    } catch {
      return { ok: false, message: 'L\'App Store ne répond pas', at };
    }
  }
}
