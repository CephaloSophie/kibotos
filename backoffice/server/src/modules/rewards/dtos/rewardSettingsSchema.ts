import { z } from 'zod';

/** Diamants de connexion : un montant par jour du cycle, puis il recommence. */
export const rewardSettingsSchema = z.object({
  enabled: z.boolean(),
  days: z.array(z.number('Un nombre entier de diamants').int('Un nombre entier de diamants').min(0, '0 au moins').max(100_000, '100 000 au plus'))
    .min(1, 'Un jour au moins').max(31, '31 jours au plus'),
  vipMultiplier: z.number('Multiplicateur : un entier').int('Multiplicateur : un entier').min(1, 'Multiplicateur : 1 au moins').max(10, 'Multiplicateur : 10 au plus'),
});
