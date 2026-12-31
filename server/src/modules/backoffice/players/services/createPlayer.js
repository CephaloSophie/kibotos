import { audit } from '../../../audit/services/audit.js';
import { publicUser } from '../../../users/domain/publicUser.js';
import { createUser } from '../../../users/services/createUser.js';

export async function createPlayer({ user: requestUser, body }) {
  const user = await createUser({
    username: body?.username,
    password: body?.password,
    displayName: body?.displayName,
    email: body?.email,
    role: 'user',
  });
  await audit(requestUser, 'user.create', { type: 'user', id: user._id, label: user.username });
  return publicUser(user);
}
