import { col } from './db.js';
import { ObjectId } from 'mongodb';
import { HttpError, oid } from './lib.js';
import { actorOf, audit } from './audit.js';
import { can, canReview } from './auth/roles.js';
import { forgetCategories } from './access.js';
import { refreshSeriesCatalog } from './user-stats.js';

/**
 * Circuit de validation du catalogue.
 *
 *   brouillon ──envoi──▶ en validation ──validée──▶ publiée
 *       ▲                    │
 *       └──── refusée ◀──────┘   (corrigée, elle peut être renvoyée)
 *
 * - On envoie à **une personne précise**, de rôle strictement supérieur
 *   (`canReview`) : c'est elle qui voit l'envoi dans sa file. L'équipe vit
 *   dans le back-office : il donne la fiche du validateur, Kibôtos en
 *   revérifie le rôle.
 * - Personne ne valide son propre envoi.
 * - Un super administrateur peut publier directement, sans validation.
 * - Chaque étape est datée, signée et versée au journal.
 */

export const STATUS_LABELS = {
  draft: 'Brouillon',
  pending: 'En validation',
  published: 'Publiée',
  rejected: 'Refusée',
};

const collectionOf = (type) => (type === 'category' ? col.categories() : col.series());

export async function loadTarget(type, id) {
  const doc = await collectionOf(type).findOne({ _id: oid(id, type === 'category' ? 'catégorie' : 'série') });
  if (!doc || (type === 'series' && doc.ownerId)) {
    throw new HttpError(404, type === 'category' ? 'Catégorie introuvable' : 'Série introuvable');
  }
  return doc;
}

/**
 * Qui peut modifier une série du catalogue (fiche, cartes, visuels) :
 * - publiée : le super administrateur seul ;
 * - en validation : le super administrateur, ou la personne chargée de la valider ;
 * - brouillon ou refusée : son auteur, ou un administrateur.
 */
export function canEditSeries(user, series) {
  if (!user || !series || series.ownerId) return false;
  if (user.role === 'superadmin') return true;
  if (series.status === 'published') return false;
  if (series.status === 'pending') {
    return String(series.review?.assignedTo?._id ?? '') === String(user._id) && can(user, 'series.review');
  }
  return String(series.createdBy?._id ?? '') === String(user._id) || can(user, 'drafts.editAny');
}

export function assertCanEditSeries(user, series) {
  if (!canEditSeries(user, series)) {
    const why = series.status === 'published'
      ? 'Une série publiée ne se modifie que par un super administrateur'
      : series.status === 'pending'
        ? 'Cette série est en validation : retirez-la de la validation pour la modifier'
        : 'Ce brouillon appartient à un autre contributeur';
    throw new HttpError(403, why);
  }
}

/** La fiche d'un validateur, telle que le back-office la transmet. */
function readReviewer(raw) {
  const valid = raw && typeof raw === 'object' && typeof raw._id === 'string' && /^[a-f\d]{24}$/i.test(raw._id)
    && typeof raw.username === 'string' && raw.username;
  if (!valid) throw new HttpError(400, 'Choisissez un validateur');
  return {
    _id: new ObjectId(raw._id),
    username: raw.username.slice(0, 60),
    displayName: String(raw.displayName ?? raw.username).slice(0, 60),
    role: raw.role,
    status: raw.status,
  };
}

const typeLabel = (type) => (type === 'category' ? 'la catégorie' : 'la série');

/** Envoie un brouillon (ou une série refusée) en validation, à une personne précise. */
export async function submitForReview(user, type, id, { assignedTo, message } = {}) {
  const target = await loadTarget(type, id);
  if (!['draft', 'rejected'].includes(target.status)) {
    throw new HttpError(409, `Seul un brouillon ou un envoi refusé peut partir en validation (${typeLabel(type)} est « ${STATUS_LABELS[target.status] ?? target.status} »)`);
  }
  const isAuthor = String(target.createdBy?._id ?? '') === String(user._id);
  if (!isAuthor && !can(user, 'drafts.editAny')) throw new HttpError(403, 'Seul l\'auteur peut envoyer ce brouillon');
  if (type === 'series' && !(await col.cards().countDocuments({ seriesId: target._id }))) {
    throw new HttpError(400, 'Une série sans carte ne peut pas être envoyée en validation');
  }

  const reviewer = readReviewer(assignedTo);
  if (!canReview(reviewer, user.role, type) || String(reviewer._id) === String(user._id)) {
    throw new HttpError(400, type === 'category'
      ? 'Une catégorie se fait valider par un super administrateur'
      : 'Choisissez un validateur de rôle supérieur au vôtre');
  }

  const now = new Date();
  const signature = actorOf(user);
  const review = {
    type,
    targetId: target._id,
    label: target.name,
    status: 'pending',
    submittedBy: signature,
    submittedAt: now,
    message: message ? String(message).slice(0, 1000) : null,
    assignedTo: actorOf(reviewer),
    decidedBy: null,
    decidedAt: null,
    comment: null,
    history: [{ at: now, by: signature, action: 'submitted', to: actorOf(reviewer), comment: message ?? null }],
  };
  const { insertedId } = await col.reviews().insertOne(review);

  await collectionOf(type).updateOne({ _id: target._id }, {
    $set: {
      status: 'pending',
      review: { _id: insertedId, assignedTo: actorOf(reviewer), submittedBy: signature, submittedAt: now },
      updatedAt: now,
      updatedBy: signature,
    },
  });
  await audit(user, `${type}.submit`, { type, id: target._id, label: target.name }, {
    comment: review.message,
    meta: { assignedTo: actorOf(reviewer) },
  });
  return { ...review, _id: insertedId };
}

/** L'auteur reprend son envoi avant décision : retour au brouillon. */
export async function withdrawReview(user, type, id) {
  const target = await loadTarget(type, id);
  if (target.status !== 'pending') throw new HttpError(409, 'Rien à retirer : ce n\'est pas en validation');
  const review = await col.reviews().findOne({ _id: target.review?._id, status: 'pending' });
  const isSubmitter = String(review?.submittedBy?._id ?? '') === String(user._id);
  if (!isSubmitter && user.role !== 'superadmin') throw new HttpError(403, 'Seul l\'auteur de l\'envoi peut le retirer');

  const now = new Date();
  const signature = actorOf(user);
  if (review) {
    await col.reviews().updateOne({ _id: review._id }, {
      $set: { status: 'withdrawn', decidedBy: signature, decidedAt: now },
      $push: { history: { at: now, by: signature, action: 'withdrawn' } },
    });
  }
  await collectionOf(type).updateOne({ _id: target._id }, {
    $set: { status: 'draft', updatedAt: now, updatedBy: signature },
    $unset: { review: '' },
  });
  await audit(user, `${type}.withdraw`, { type, id: target._id, label: target.name });
}

/** Rend publique une série du catalogue : ses cartes deviennent visibles. */
async function publishTarget(type, target, signature, now) {
  await collectionOf(type).updateOne({ _id: target._id }, {
    $set: { status: 'published', publishedAt: now, publishedBy: signature, updatedAt: now, updatedBy: signature },
    $unset: { review: '' },
  });
  if (type === 'series') {
    await col.cards().updateMany({ seriesId: target._id }, { $set: { published: true } });
    await refreshSeriesCatalog(target._id);
  } else {
    forgetCategories();
  }
}

export async function loadReview(id) {
  const review = await col.reviews().findOne({ _id: oid(id, 'validation') });
  if (!review) throw new HttpError(404, 'Validation introuvable');
  return review;
}

function assertCanDecide(user, review) {
  if (review.status !== 'pending') throw new HttpError(409, 'Cette validation est déjà tranchée');
  if (String(review.submittedBy?._id) === String(user._id)) {
    throw new HttpError(403, 'On ne valide pas son propre envoi');
  }
  const assigned = String(review.assignedTo?._id) === String(user._id);
  if (!assigned && user.role !== 'superadmin') throw new HttpError(403, 'Cette validation est assignée à quelqu\'un d\'autre');
  if (!canReview(user, review.submittedBy?.role, review.type)) {
    throw new HttpError(403, 'Votre rôle ne permet pas de trancher cet envoi');
  }
}

export async function decideReview(user, reviewId, decision, comment) {
  const review = await loadReview(reviewId);
  assertCanDecide(user, review);
  if (decision === 'rejected' && !String(comment ?? '').trim()) {
    throw new HttpError(400, 'Dites pourquoi vous refusez : l\'auteur doit savoir quoi corriger');
  }
  const target = await loadTarget(review.type, review.targetId);
  const now = new Date();
  const signature = actorOf(user);
  const note = comment ? String(comment).slice(0, 1000) : null;

  await col.reviews().updateOne({ _id: review._id }, {
    $set: { status: decision, decidedBy: signature, decidedAt: now, comment: note },
    $push: { history: { at: now, by: signature, action: decision, comment: note } },
  });

  if (decision === 'approved') {
    await publishTarget(review.type, target, signature, now);
  } else {
    await collectionOf(review.type).updateOne({ _id: target._id }, {
      $set: {
        status: 'rejected',
        rejection: { by: signature, at: now, comment: note },
        updatedAt: now,
        updatedBy: signature,
      },
      $unset: { review: '' },
    });
  }
  await audit(user, `${review.type}.${decision === 'approved' ? 'approve' : 'reject'}`, {
    type: review.type, id: target._id, label: target.name,
  }, { comment: note, meta: { submittedBy: review.submittedBy } });

  return col.reviews().findOne({ _id: review._id });
}

export async function reassignReview(user, reviewId, assignedTo) {
  const review = await loadReview(reviewId);
  if (review.status !== 'pending') throw new HttpError(409, 'Cette validation est déjà tranchée');
  const assigned = String(review.assignedTo?._id) === String(user._id);
  if (!assigned && user.role !== 'superadmin') throw new HttpError(403, 'Seul le validateur assigné ou un super administrateur peut réassigner');

  const reviewer = readReviewer(assignedTo);
  if (!canReview(reviewer, review.submittedBy?.role, review.type)
    || String(reviewer._id) === String(review.submittedBy?._id)) {
    throw new HttpError(400, 'Ce compte ne peut pas valider cet envoi');
  }
  const now = new Date();
  const signature = actorOf(user);
  await col.reviews().updateOne({ _id: review._id }, {
    $set: { assignedTo: actorOf(reviewer) },
    $push: { history: { at: now, by: signature, action: 'reassigned', to: actorOf(reviewer) } },
  });
  await collectionOf(review.type).updateOne({ _id: review.targetId }, { $set: { 'review.assignedTo': actorOf(reviewer) } });
  await audit(user, 'review.reassign', { type: review.type, id: review.targetId, label: review.label }, {
    meta: { from: review.assignedTo, to: actorOf(reviewer) },
  });
  return col.reviews().findOne({ _id: review._id });
}

/** Publication directe, sans validation : super administrateur seulement. */
export async function publishDirectly(user, type, id) {
  if (user.role !== 'superadmin') throw new HttpError(403, 'Seul un super administrateur publie sans validation');
  const target = await loadTarget(type, id);
  if (target.status === 'published') throw new HttpError(409, 'Déjà publiée');
  if (type === 'series' && !(await col.cards().countDocuments({ seriesId: target._id }))) {
    throw new HttpError(400, 'Une série sans carte ne peut pas être publiée');
  }
  const now = new Date();
  const signature = actorOf(user);
  if (target.review?._id) {
    await col.reviews().updateOne({ _id: target.review._id, status: 'pending' }, {
      $set: { status: 'approved', decidedBy: signature, decidedAt: now, comment: 'Publiée directement' },
      $push: { history: { at: now, by: signature, action: 'approved', comment: 'Publiée directement' } },
    });
  }
  await publishTarget(type, target, signature, now);
  await audit(user, `${type}.publish`, { type, id: target._id, label: target.name });
}

