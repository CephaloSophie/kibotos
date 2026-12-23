import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { fail, fingerprint, isInt, validatePayload } from '../domain/publicationSchema.js';

/**
 * Les réglages de l'économie, publiés par le back-office.
 *
 * Le back-office en est le seul auteur ; Kibôtos n'en garde que la dernière
 * publication (`settings`, `_id: 'economie'`) et une copie en mémoire. Il ne
 * l'appelle jamais : back-office arrêté, rien ne change pour les joueurs.
 * Sans publication, `current()` rend `null` et tout reste comme avant.
 */
const SETTINGS_ID = 'economie';
let memory = null;

/** Au démarrage : la dernière publication reçue passe en mémoire. */
export async function loadPublication() {
  memory = await col.settings().findOne({ _id: SETTINGS_ID });
  return memory;
}

/** Les réglages en vigueur, ou `null` si le back-office n'a encore rien publié. */
export const current = () => memory?.payload ?? null;

export const publicationState = () => ({
  revision: memory?.revision ?? 0,
  hash: memory?.hash ?? null,
  receivedAt: memory?.receivedAt ?? null,
});

/**
 * Reçoit une publication. Le même numéro avec la même empreinte est un
 * renvoi : accepté sans rien faire. Une révision dépassée, ou le même numéro
 * avec un autre contenu, est refusée (409).
 */
export async function receivePublication({ revision, hash, payload } = {}) {
  if (!isInt(revision, 1, Number.MAX_SAFE_INTEGER)) fail('revision');
  validatePayload(payload);
  if (fingerprint(payload) !== hash) throw new HttpError(400, 'Publication refusée : empreinte inexacte');

  const known = publicationState();
  if (revision === known.revision && hash === known.hash) return { ...known, applied: false };
  if (revision <= known.revision) {
    const err = new HttpError(409, `Révision ${revision} dépassée : Kibôtos en est à la ${known.revision}`);
    err.code = 'revision-depassee';
    throw err;
  }

  const doc = { revision, hash, payload, receivedAt: new Date() };
  try {
    await col.settings().updateOne(
      { _id: SETTINGS_ID, $or: [{ revision: { $lt: revision } }, { revision: { $exists: false } }] },
      { $set: doc },
      { upsert: true },
    );
  } catch (err) {
    // Le filtre a écarté le document et l'upsert l'a trouvé : une révision plus récente est passée.
    if (err?.code !== 11000) throw err;
    await loadPublication();
    throw new HttpError(409, 'Une révision plus récente vient d\'être reçue');
  }
  memory = { _id: SETTINGS_ID, ...doc };
  return { ...publicationState(), applied: true };
}

/** Pour les tests : repart sans publication. */
export function forgetPublication() { memory = null; }
