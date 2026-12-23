import { ObjectId } from 'mongodb';

/**
 * Périmètre de la requête : le collectionneur, et la catégorie active.
 *
 * La catégorie arrive par l'en-tête `X-Kibotos-Category` (posé une fois pour
 * toutes par le client) ou `?category=`. `all` ou rien : toutes catégories.
 */
export function scope(req, _res, next) {
  const raw = req.headers['x-kibotos-category'] ?? req.query.category;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const categoryId = typeof value === 'string' && /^[a-f\d]{24}$/i.test(value) ? new ObjectId(value) : null;
  req.scope = { userId: req.user?._id ?? null, categoryId };
  next();
}
