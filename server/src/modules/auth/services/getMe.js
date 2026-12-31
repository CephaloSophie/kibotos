import { publicUser } from '../../users/domain/publicUser.js';

export function getMe({ user }) {
  return { user: publicUser(user) };
}
