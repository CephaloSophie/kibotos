import { createPrivateKey } from 'node:crypto';
import { AppError } from '../../../core/errors/AppError.js';
import type { StoreCheck } from '../types/StoreCheck.js';
import type { StoreCredentials } from '../types/StoreCredentials.js';
import type { StoreGateway } from '../types/StoreGateway.js';
import { signJwt } from './signJwt.js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const TIMEOUT_MS = 10_000;

export class GooglePlayGateway implements StoreGateway {
  /** Le fichier JSON du compte de service, collé en entier. */
  parseKey(raw: string): { privateKey: string; issuer: string } {
    try {
      const file = JSON.parse(raw) as { type?: string; client_email?: string; private_key?: string };
      if (file.type !== 'service_account' || !file.client_email || !file.private_key) throw new Error('champs');
      createPrivateKey(file.private_key);
      return { privateKey: file.private_key, issuer: file.client_email };
    } catch {
      throw new AppError(400, 'Collez le fichier JSON complet du compte de service Google');
    }
  }

  async check({ appIdentifier, issuer, privateKey }: StoreCredentials): Promise<StoreCheck> {
    const at = new Date();
    try {
      const now = Math.floor(at.getTime() / 1000);
      const assertion = signJwt('RS256', privateKey, { iss: issuer, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 600 });
      const token = await fetch(TOKEN_URL, {
        method: 'POST',
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!token.ok) return { ok: false, message: 'Google refuse cette clé de compte de service', at };
      const { access_token } = await token.json() as { access_token: string };
      const app = await fetch(`${API}/${encodeURIComponent(appIdentifier)}/inappproducts?maxResults=1`, {
        headers: { authorization: `Bearer ${access_token}` }, signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (app.ok) return { ok: true, message: 'Compte Google Play relié', at };
      return {
        ok: false, at,
        message: app.status === 404 ? 'Google ne connaît pas ce nom de paquet' : 'Clé valide, mais sans accès à cette application dans la Play Console',
      };
    } catch {
      return { ok: false, message: 'Google Play ne répond pas', at };
    }
  }
}
