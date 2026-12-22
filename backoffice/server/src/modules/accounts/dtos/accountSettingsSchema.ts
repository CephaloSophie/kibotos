import { z } from 'zod';

const whole = (max: number, label: string) => z.number(`${label} : un nombre entier`).int(`${label} : un nombre entier`)
  .min(0, `${label} : 0 au moins`).max(max, `${label} : ${max} au plus`);

/** Le compte gratuit et le VIP. `null` : sans limite. */
export const accountSettingsSchema = z.object({
  freeBinders: whole(1000, 'Classeurs à l\'inscription'),
  freeBinderCapacity: whole(100_000, 'Cartes par classeur').min(1, 'Cartes par classeur : 1 au moins').nullable(),
  freeScansPerDay: whole(100_000, 'Scans par jour').nullable(),
  vipScansPerDay: whole(100_000, 'Scans par jour des VIP').nullable(),
  vipExtraBinders: whole(1000, 'Classeurs de plus pour les VIP'),
  welcome: z.object({
    diamonds: whole(100_000, 'Diamants offerts'),
    vipDays: whole(3650, 'Jours VIP offerts'),
    scans: whole(100_000, 'Scans offerts'),
  }),
});
