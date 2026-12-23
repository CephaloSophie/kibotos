/**
 * Rôles et permissions.
 *
 * Tout compte de Kibôtos est un collectionneur : il a sa collection, ses
 * séries privées, ses classeurs. Les trois rôles d'administration sont ceux de
 * l'équipe, dont les comptes vivent dans le back-office ; ils arrivent ici
 * avec chaque appel du canal de service (`serviceApp.js`). Chacun hérite des
 * droits de celui d'en dessous :
 *
 * | Rôle         | Peut                                                              |
 * |--------------|-------------------------------------------------------------------|
 * | `editor`     | préparer des séries (saisie, import JSON), proposer une catégorie, |
 * |              | et les envoyer en validation à un rôle supérieur                   |
 * | `admin`      | valider ou refuser ce qu'on lui a assigné, retoucher un brouillon  |
 * | `superadmin` | publier directement, gérer catégories, prix publiés, comptes       |
 *
 * Personne ne valide son propre envoi : la validation va toujours à un rôle
 * strictement supérieur à celui qui envoie.
 */
export const ROLES = ['user', 'editor', 'admin', 'superadmin'];

export const ROLE_LABELS = {
  user: 'Collectionneur',
  editor: 'Contributeur',
  admin: 'Administrateur',
  superadmin: 'Super administrateur',
};

export const rank = (role) => Math.max(0, ROLES.indexOf(role));
export const isRole = (role) => ROLES.includes(role);

/** Permission → rôle minimum requis. */
export const PERMISSIONS = {
  'admin.access': 'editor',
  'series.draft': 'editor',
  'category.propose': 'editor',
  'series.review': 'admin',
  'drafts.editAny': 'admin',
  'audit.readAll': 'admin',
  'series.publish': 'superadmin',
  'series.editPublished': 'superadmin',
  'card.price': 'superadmin',
  'category.review': 'superadmin',
  'category.manage': 'superadmin',
  'user.manage': 'superadmin',
  'economy.publish': 'superadmin',
};

export function can(user, permission) {
  if (!user || user.status !== 'active') return false;
  const needed = PERMISSIONS[permission];
  if (!needed) return false;
  return rank(user.role) >= rank(needed);
}

export const permissionsOf = (user) => Object.keys(PERMISSIONS).filter((p) => can(user, p));

/**
 * Qui peut valider un envoi de `submitter` : un rôle strictement supérieur,
 * administrateur au moins. Une catégorie structure toute l'application : seul
 * un super administrateur la valide.
 */
export function canReview(reviewer, submitterRole, type = 'series') {
  if (!reviewer || reviewer.status !== 'active') return false;
  if (type === 'category') return reviewer.role === 'superadmin';
  return rank(reviewer.role) >= rank('admin') && rank(reviewer.role) > rank(submitterRole);
}
