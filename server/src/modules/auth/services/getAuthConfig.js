import { config } from '../../../core/config/config.js';
import { col } from '../../../core/database/collections.js';

/** Ce que l'écran de connexion doit savoir avant toute session. */
export async function getAuthConfig() {
  const users = await col.users().estimatedDocumentCount();
  return { signupOpen: config.signupOpen(), needsSetup: users === 0 };
}
