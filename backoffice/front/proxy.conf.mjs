// L'interface en développement (npm run backoffice:dev) parle à l'API de l'environnement dev.
const target = `http://127.0.0.1:${process.env.BACKOFFICE_PORT || 4240}`;

export default {
  '/api': { target, secure: false },
  '/images': { target, secure: false },
};
