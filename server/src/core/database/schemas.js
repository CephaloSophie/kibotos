import { isDeepStrictEqual } from 'node:util';

/*
 * Ce que MongoDB vérifie lui-même à chaque écriture.
 *
 * Seulement ce dont l'absence rendrait une donnée fausse : à qui elle est, ce
 * qu'elle compte, et les égalités que tout le reste suppose. Le détail d'un
 * champ reste l'affaire du module qui l'écrit. Un document d'avant ces règles
 * qui ne les suivrait pas n'est pas bloqué (`moderate`) : `npm run data:check`
 * le montre.
 */
const id = { bsonType: 'objectId' };
const date = { bsonType: 'date' };
const text = { bsonType: 'string', minLength: 1 };
const whole = (minimum = 0, maximum = Number.MAX_SAFE_INTEGER) => ({ bsonType: 'number', multipleOf: 1, minimum, maximum });
const amount = { bsonType: 'number', minimum: 0 };
const oneOf = (...values) => ({ enum: values });
const listOf = (items, more = {}) => ({ bsonType: 'array', items, ...more });
const orNull = (rule) => ({ anyOf: [{ bsonType: 'null' }, rule] });
const shape = (required, optional = {}) => ({ bsonType: 'object', required: Object.keys(required), properties: { ...required, ...optional } });

const STATUS = oneOf('draft', 'pending', 'published', 'rejected');
const side = shape({ cardId: id, seriesId: id, quantity: whole(1) });

const SHAPES = {
  users: shape({
    username: { bsonType: 'string', pattern: '^[a-z0-9][a-z0-9._-]{2,31}$' }, passwordHash: text,
    role: oneOf('user', 'editor', 'admin', 'superadmin'), status: oneOf('active', 'disabled', 'deleting'), createdAt: date,
  }, { categoryIds: listOf(id), activeCategoryId: orNull(id), maxBinders: orNull(whole()) }),
  sessions: shape({ tokenHash: { bsonType: 'string', pattern: '^[0-9a-f]{64}$' }, userId: id, expiresAt: date }),

  categories: shape({ name: text, slug: text, status: STATUS }),
  series: shape({ name: text, setNumber: text, language: text, status: STATUS, categoryId: id, ownerId: orNull(id) }),
  cards: shape({
    seriesId: id, ownerId: orNull(id), published: { bsonType: 'bool' }, index: whole(1), number: text, name: text,
  }, { priceEur: orNull(amount), basePriceEur: orNull(amount) }),

  userSeries: shape({ userId: id, seriesId: id }, {
    runs: whole(1, 20), starred: listOf(whole(1, 20)), accueil: orNull(whole(1, 20)),
    goal: orNull(oneOf('principal', 'master', 'ultra')),
    stats: orNull(shape({ ownedDistinct: whole(), ownedQty: whole() }, {
      singles: whole(), duplicatedCards: whole(), duplicatedCopies: whole(), missing: whole(),
    })),
  }),
  items: shape({
    userId: id, cardId: id, seriesId: id, quantity: whole(1),
    copies: listOf(shape({ _id: id, acquiredAt: date }), { minItems: 1 }),
  }, { tags: listOf({ bsonType: 'string' }), favoriteIds: listOf(id) }),
  favorites: shape({ userId: id, name: text }),
  batches: shape({ userId: id, createdAt: date, lines: listOf(side) }),
  movements: shape({
    userId: id, kind: oneOf('trade', 'gift', 'sale', 'loss'), at: date, out: side, cancelled: { bsonType: 'bool' },
  }, { in: orNull(side), priceEur: orNull(amount) }),
  inventories: shape({ userId: id, status: oneOf('open', 'closed', 'abandoned'), startedAt: date, lines: { bsonType: 'array' } }),

  wallets: shape({ userId: id, diamonds: whole(), scanCredits: whole(), binders: { bsonType: 'array' }, ops: listOf(text) }),
  walletOps: shape({
    userId: id, opId: text, type: oneOf('daily', 'welcome', 'purchase', 'binder', 'grant'), at: date,
    status: oneOf('pending', 'done', 'abandoned', 'refused'),
  }),
};

const same = (a, b) => ({ $eq: [a, { $add: [].concat(b) }] });
const ifStats = (...equalities) => ({ $or: [{ $eq: [{ $type: '$stats.duplicatedCopies' }, 'missing'] }, { $and: equalities }] });

/** Les égalités du projet : une quantité est le compte de ses exemplaires, et les compteurs d'une série s'additionnent. */
const EQUALITIES = {
  items: { $eq: ['$quantity', { $size: { $ifNull: ['$copies', []] } }] },
  userSeries: ifStats(
    same('$stats.ownedQty', ['$stats.singles', '$stats.duplicatedCopies']),
    same('$stats.ownedDistinct', ['$stats.singles', '$stats.duplicatedCards']),
  ),
};

/** La règle d'une collection : sa forme et ses égalités. */
export const RULES = Object.fromEntries(Object.entries(SHAPES).map(([name, $jsonSchema]) => [
  name, { $jsonSchema, ...(EQUALITIES[name] ? { $expr: EQUALITIES[name] } : {}) },
]));

const UNAUTHORIZED = 13;
const OPTIONS = { validationLevel: 'moderate', validationAction: 'error' };

/**
 * Pose les règles qui manquent ou qui ont changé, à chaque démarrage. Changer
 * celles d'une collection existante demande le droit `collMod` : sans lui, le
 * serveur ouvre quand même, et rend le nom des collections restées sans règle.
 */
export async function ensureSchemas(database) {
  const existing = new Map((await database.listCollections().toArray()).map((c) => [c.name, c.options]));
  const refused = await Promise.all(Object.entries(RULES).map(async ([name, validator]) => {
    if (!existing.has(name)) return void await database.createCollection(name, { validator, ...OPTIONS });
    if (isDeepStrictEqual(existing.get(name)?.validator, validator)) return undefined;
    return database.command({ collMod: name, validator, ...OPTIONS }).then(() => undefined, (err) => {
      if (err.code !== UNAUTHORIZED) throw err;
      return name;
    });
  }));
  return refused.filter(Boolean);
}
