import { z } from 'zod';
import type { Page } from './Page.js';

/** Au-delà, compter exactement coûterait un parcours pour un chiffre que personne ne lit. */
export const COUNT_MAX = 10_000;

export const pagingSchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  limit: z.coerce.number().int().min(1).max(100).catch(25),
});

export type Paging = z.infer<typeof pagingSchema>;

export const toPage = <T>(data: T[], total: number, { page, limit }: Paging): Page<T> => ({
  data,
  meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)), capped: total >= COUNT_MAX },
});
