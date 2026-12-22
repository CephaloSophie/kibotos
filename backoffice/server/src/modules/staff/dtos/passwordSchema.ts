import { z } from 'zod';

/** Douze caractères : ces comptes touchent à l'argent. */
export const passwordSchema = z.string('Donnez un mot de passe').min(12, '12 caractères au moins').max(200, '200 caractères au plus');
