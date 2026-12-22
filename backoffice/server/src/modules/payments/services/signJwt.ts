import { createPrivateKey, sign } from 'node:crypto';

const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');

/** Jeton signé avec la clé privée du compte : RS256 pour Google, ES256 pour Apple. */
export function signJwt(algorithm: 'RS256' | 'ES256', privateKey: string, claims: object, header: object = {}): string {
  const content = `${encode({ alg: algorithm, typ: 'JWT', ...header })}.${encode(claims)}`;
  const signature = sign('sha256', Buffer.from(content), {
    key: createPrivateKey(privateKey),
    // Un JWT attend la signature brute, pas l'enveloppe DER d'OpenSSL.
    ...(algorithm === 'ES256' ? { dsaEncoding: 'ieee-p1363' as const } : {}),
  });
  return `${content}.${signature.toString('base64url')}`;
}
