/** Charge `backoffice/server/.env` s'il existe ; une variable déjà définie (PM2) l'emporte. */
export function loadEnv(): void {
  try {
    process.loadEnvFile(new URL('../../../.env', import.meta.url));
  } catch {
    // Sans fichier, l'environnement seul fait foi.
  }
}
