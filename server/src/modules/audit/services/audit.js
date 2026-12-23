import { col } from '../../../core/database/collections.js';

/**
 * Journal des modifications de l'administration.
 *
 * Chaque écriture sur le catalogue, les catégories, les prix ou les comptes y
 * laisse une ligne : **qui** (identifiant et nom affiché, figés au moment de
 * l'action), **quoi**, **sur quoi**, **quand**, et le détail des champs
 * modifiés (avant → après). Il n'est jamais purgé.
 */

/** Signature figée d'un compte, telle qu'on l'affiche à côté d'une modification. */
export const actorOf = (user) => (user ? {
  _id: user._id,
  username: user.username,
  displayName: user.displayName ?? user.username,
  role: user.role,
} : { _id: null, username: 'systeme', displayName: 'Système', role: 'system' });

/** Différences champ par champ, pour les champs listés. */
export function diff(before, after, fields) {
  const changes = [];
  for (const field of fields) {
    const from = before?.[field] ?? null;
    const to = after?.[field] ?? null;
    if (JSON.stringify(from) !== JSON.stringify(to)) changes.push({ field, from, to });
  }
  return changes;
}

/**
 * @param {object} actor   compte qui agit (req.user)
 * @param {string} action  ex. 'series.update', 'card.price', 'review.approve'
 * @param {object} target  { type, id, label, seriesId? }
 * @param {object} [extra] { changes, comment, meta }
 */
export async function audit(actor, action, target, extra = {}) {
  const doc = lineOf(actor, action, target, extra);
  await col.auditLogs().insertOne(doc);
  return doc;
}

/** Une ligne par cible, en une seule écriture : `[{ target, changes }]`. */
export async function auditMany(actor, action, entries) {
  if (entries.length) await col.auditLogs().insertMany(entries.map((e) => lineOf(actor, action, e.target, e)), { ordered: false });
}

function lineOf(actor, action, target, extra) {
  return {
    at: new Date(),
    actor: actorOf(actor),
    action,
    target: {
      type: target.type,
      id: target.id ?? null,
      label: target.label ?? null,
      seriesId: target.seriesId ?? (target.type === 'series' ? target.id : null),
    },
    changes: extra.changes ?? [],
    comment: extra.comment ?? null,
    meta: extra.meta ?? null,
  };
}
