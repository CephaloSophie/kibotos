import type { AuditChange } from '../types/AuditChange.js';

/** Différences champ par champ, avant → après. */
export function diffOf<T extends object>(before: T, after: T, fields: (keyof T & string)[]): AuditChange[] {
  return fields
    .map((field) => ({ field, from: before[field] ?? null, to: after[field] ?? null }))
    .filter((c) => JSON.stringify(c.from) !== JSON.stringify(c.to));
}
