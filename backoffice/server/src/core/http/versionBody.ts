import { z } from 'zod';

/** La version que l'auteur avait sous les yeux, envoyée avec chaque modification. */
export const versionBody = z.object({ version: z.number('Version manquante : rechargez la page').int().min(1) });
