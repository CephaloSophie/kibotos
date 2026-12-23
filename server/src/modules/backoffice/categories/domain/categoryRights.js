import { can } from '../../../auth/domain/roles.js';

/**
 * Catégories : le niveau au-dessus des séries (Pokémon, One Piece, Dragon
 * Ball, football…). Un super administrateur les crée et les publie
 * directement ; un contributeur ou un administrateur peut en proposer une,
 * qu'un super administrateur valide.
 */
export function rightsOn(user, category) {
  const isAuthor = String(category.createdBy?._id ?? '') === String(user._id);
  const manage = can(user, 'category.manage');
  return {
    edit: manage || (isAuthor && ['draft', 'rejected'].includes(category.status)),
    submit: ['draft', 'rejected'].includes(category.status) && (isAuthor || manage),
    withdraw: category.status === 'pending' && (isAuthor || manage),
    publish: manage && category.status !== 'published',
    delete: manage || (isAuthor && category.status !== 'published'),
  };
}
