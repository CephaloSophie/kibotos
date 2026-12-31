const last = new Map();

/**
 * Fait passer les tâches d'une même clé l'une après l'autre, dans l'ordre
 * d'arrivée ; deux clés ne s'attendent jamais.
 *
 * Presque toute écriture relit un document, le modifie et le réécrit : deux
 * « + » rapprochés sur la même carte lisaient la même quantité, et l'un des
 * deux exemplaires disparaissait. En mémoire, donc pour une seule instance
 * (docs/architecture.md).
 */
export function inTurn(key, task) {
  const id = String(key);
  const mine = (last.get(id) ?? Promise.resolve()).then(task);
  // La suivante passe même si celle-ci échoue.
  const settled = mine.catch(() => {}).then(() => { if (last.get(id) === settled) last.delete(id); });
  last.set(id, settled);
  return mine;
}
