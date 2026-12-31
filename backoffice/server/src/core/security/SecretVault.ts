import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { AppError } from '../errors/AppError.js';

const VERSION = 'v1';

/**
 * Coffre des clés de stores : AES-256-GCM, un vecteur aléatoire par secret.
 *
 * Le contexte (« google-play:privateKey ») est authentifié avec le secret : un
 * texte chiffré recopié sur un autre compte ou un autre champ ne s'ouvre pas.
 * La clé maître vit dans l'environnement, jamais en base.
 */
export class SecretVault {
  private readonly key: Buffer | null;

  constructor(masterKey: string) {
    const key = masterKey ? Buffer.from(masterKey, 'base64') : null;
    if (key && key.length !== 32) throw new Error('BACKOFFICE_MASTER_KEY : 32 octets en base64 (openssl rand -base64 32)');
    this.key = key;
  }

  get ready(): boolean {
    return this.key !== null;
  }

  seal(secret: string, context: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.requireKey(), iv);
    cipher.setAAD(Buffer.from(context));
    const data = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
    return [VERSION, iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join('.');
  }

  open(sealed: string, context: string): string {
    const [version, iv, tag, data] = sealed.split('.');
    if (version !== VERSION || !iv || !tag || data === undefined) throw new AppError(500, 'Secret illisible');
    try {
      const decipher = createDecipheriv('aes-256-gcm', this.requireKey(), Buffer.from(iv, 'base64'));
      decipher.setAAD(Buffer.from(context));
      decipher.setAuthTag(Buffer.from(tag, 'base64'));
      return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(409, 'Clé illisible : la clé maître a changé. Enregistrez-la de nouveau.', 'cle-maitre');
    }
  }

  /** De quoi reconnaître une clé sans jamais la montrer. */
  static fingerprint(secret: string): string {
    return createHash('sha256').update(secret).digest('hex').slice(0, 12);
  }

  private requireKey(): Buffer {
    if (!this.key) throw new AppError(409, 'Réglez BACKOFFICE_MASTER_KEY avant d\'enregistrer une clé de store', 'cle-maitre-absente');
    return this.key;
  }
}
