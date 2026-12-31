import { asyncRoute } from './asyncRoute.js';
import { inTurn } from './inTurn.js';
import { Reply } from './Reply.js';

/**
 * Branche un cas d'usage sur une route : il reçoit ce que la requête apporte,
 * rend ce qu'il faut répondre, et ne sait rien d'Express. Une erreur
 * (`HttpError`) remonte à `apiErrors`.
 *
 * Les écritures d'un même compte passent l'une après l'autre (`inTurn`).
 */
export const respond = (useCase, status = 200) => asyncRoute(async (req, res) => {
  const { user, session, scope, params, query, body, files } = req;
  const run = () => useCase({ user, session, scope, params, query, body, files });
  const result = await (user && req.method !== 'GET' ? inTurn(user._id, run) : run());
  const reply = result instanceof Reply ? result : new Reply(result);
  for (const [name, value] of Object.entries(reply.headers)) res.setHeader(name, value);
  res.status(reply.status ?? status);
  // Un texte est déjà mis en forme (un fichier) : l'envoyer par `json` le mettrait entre guillemets.
  if (typeof reply.body === 'string') res.send(reply.body);
  else res.json(reply.body);
});
