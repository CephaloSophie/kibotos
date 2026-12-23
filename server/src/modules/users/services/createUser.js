import { col } from '../../../core/database/collections.js';
import { HttpError } from '../../../core/http/HttpError.js';
import { normalize } from '../../../core/text.js';
import { hashPassword, passwordProblem } from '../../auth/domain/passwords.js';
import { isRole } from '../../auth/domain/roles.js';
import { normalizeUsername, USERNAME_RX } from '../domain/username.js';

/* Listes de favoris proposées à tout nouveau collectionneur. */
const STARTER_FAVORITES = [
  { name: 'Coup de cœur', color: '#f43f5e', emoji: '❤️' },
  { name: 'À échanger', color: '#f59e0b', emoji: '🔁' },
  { name: 'Pièces maîtresses', color: '#8b5cf6', emoji: '💎' },
];

/**
 * Crée un compte. Tout compte est collectionneur ; `role` ajoute
 * éventuellement un niveau d'administration.
 */
export async function createUser({
  username, password, displayName, email = null, role = 'user', categoryIds = [], starterFavorites = true,
}) {
  const name = normalizeUsername(username);
  if (!USERNAME_RX.test(name)) {
    throw new HttpError(400, 'Identifiant : 3 à 32 caractères, lettres minuscules, chiffres, « . », « _ » ou « - »');
  }
  const problem = passwordProblem(password, name);
  if (problem) throw new HttpError(400, problem);
  if (!isRole(role)) throw new HttpError(400, 'Rôle inconnu');

  const cleanEmail = email ? String(email).trim().toLowerCase().slice(0, 200) : null;
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new HttpError(400, 'Adresse e-mail invalide');

  const now = new Date();
  const doc = {
    username: name,
    displayName: String(displayName ?? '').trim().slice(0, 60) || name,
    searchName: normalize(String(displayName ?? '').trim().slice(0, 60) || name),
    ...(cleanEmail ? { email: cleanEmail } : {}),
    passwordHash: await hashPassword(password),
    role,
    status: 'active',
    categoryIds,
    activeCategoryId: categoryIds[0] ?? null,
    createdAt: now,
    updatedAt: now,
    passwordChangedAt: now,
    lastLoginAt: null,
  };

  try {
    const { insertedId } = await col.users().insertOne(doc);
    doc._id = insertedId;
  } catch (err) {
    if (err?.code === 11000) {
      throw new HttpError(409, err.keyPattern?.email ? 'Cette adresse e-mail est déjà utilisée' : `L'identifiant « ${name} » est déjà pris`);
    }
    throw err;
  }

  if (starterFavorites) {
    await col.favorites().insertMany(STARTER_FAVORITES.map((f, order) => ({
      ...f, userId: doc._id, order, createdAt: now,
    })));
  }
  return doc;
}
