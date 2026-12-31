import { permissionsOf, ROLE_LABELS } from '../../auth/domain/roles.js';

/** Ce qu'un compte montre de lui-même : jamais l'empreinte du mot de passe. */
export function publicUser(user) {
  if (!user) return null;
  return {
    _id: user._id,
    username: user.username,
    displayName: user.displayName ?? user.username,
    email: user.email ?? null,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role] ?? user.role,
    status: user.status,
    categoryIds: user.categoryIds ?? [],
    activeCategoryId: user.activeCategoryId ?? null,
    // Limite de classeurs propre au compte ; null : celle par défaut (binderQuota.js).
    maxBinders: Number.isInteger(user.maxBinders) ? user.maxBinders : null,
    permissions: permissionsOf(user),
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}
