import { config } from '../../../core/config/config.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { giveWelcome } from '../../economy/services/rewards.js';
import { createUser } from '../../users/services/createUser.js';
import { openSession } from './openSession.js';

export async function register({ body, client }) {
  if (!config.signupOpen()) throw new HttpError(403, 'Les inscriptions sont fermées : demandez un compte à un administrateur');
  const user = await createUser({
    username: body?.username,
    password: body?.password,
    displayName: body?.displayName,
    email: body?.email,
    role: 'user',
  });
  // Un cadeau manqué ne doit pas faire échouer une inscription déjà enregistrée.
  await giveWelcome(user._id).catch((err) => console.error('[bienvenue]', err));
  return openSession(user, client);
}
