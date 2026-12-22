import type { z } from 'zod';
import { AppError } from '../errors/AppError.js';

/** Contrôle une entrée ; le premier défaut fait le message, tous sont détaillés. */
export function validate<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input ?? {});
  if (parsed.success) return parsed.data;
  const details = parsed.error.issues.slice(0, 30).map((i) => ({ field: i.path.join('.'), message: i.message }));
  const first = details[0];
  throw new AppError(400, first ? `${first.field ? `${first.field} : ` : ''}${first.message}` : 'Données invalides', 'invalide', details);
}
