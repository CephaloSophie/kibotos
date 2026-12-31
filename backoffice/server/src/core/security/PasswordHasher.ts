import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const PARAMS = { N: 32_768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const KEY_LENGTH = 32;

const derive = (password: string, salt: Buffer): Promise<Buffer> => new Promise((resolve, reject) => {
  scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, PARAMS, (err, key) => (err ? reject(err) : resolve(key)));
});

/** Mots de passe de l'équipe, en scrypt : `scrypt$<sel>$<empreinte>`. */
export class PasswordHasher {
  private decoy: Promise<string> | null = null;

  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    return `scrypt$${salt.toString('base64')}$${(await derive(password, salt)).toString('base64')}`;
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const [, salt, key] = stored.split('$');
    if (!salt || !key) return false;
    const expected = Buffer.from(key, 'base64');
    const given = await derive(password, Buffer.from(salt, 'base64'));
    return expected.length === given.length && timingSafeEqual(expected, given);
  }

  /** Compte inconnu : le même travail, pour que le temps de réponse ne le dise pas. */
  async verifyDecoy(password: string): Promise<false> {
    this.decoy ??= this.hash(randomBytes(12).toString('hex'));
    await this.verify(password, await this.decoy);
    return false;
  }
}
