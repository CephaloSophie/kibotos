import { createApp } from '../app/app.js';
import { createServiceApp, SERVICE_KEY_MIN } from '../app/serviceApp.js';
import { config } from '../core/config/config.js';

export function listenToPlayers() {
  const [port, host] = [config.port(), config.host()];
  return createApp().listen(port, host, () => console.log(`✔ Kibôtos sur http://${host}:${port}`));
}

/** La porte du back-office : une autre écoute, sur cette machine seulement ; null sans clé. */
export function listenToBackoffice() {
  if (config.serviceKey().length < SERVICE_KEY_MIN) {
    console.warn(`⚠ Canal du back-office fermé : KIBOTOS_SERVICE_KEY absente ou de moins de ${SERVICE_KEY_MIN} caractères`);
    return null;
  }
  const port = config.servicePort();
  const server = createServiceApp().listen(port, '127.0.0.1', () => console.log(`✔ Canal du back-office sur 127.0.0.1:${port}`));
  // Port déjà pris : le site des joueurs reste ouvert, seul le back-office est privé de Kibôtos.
  server.on('error', (err) => console.error(`✖ Canal du back-office fermé (port ${port}) : ${err.message}`));
  // Un import de série avec ses visuels peut durer plus de cinq minutes.
  server.requestTimeout = 0;
  return server;
}
