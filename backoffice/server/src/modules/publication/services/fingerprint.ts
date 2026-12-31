import { createHash } from 'node:crypto';

/** JSON aux clés triées, comme `canonical()` chez Kibôtos : l'empreinte se compare des deux côtés. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    return `{${Object.keys(source).sort().map((k) => `${JSON.stringify(k)}:${canonical(source[k])}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

export const fingerprint = (payload: unknown): string => createHash('sha256').update(canonical(payload)).digest('hex');
