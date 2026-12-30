import { ObjectId } from 'mongodb';

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
}

export const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function oid(value, label = 'identifiant') {
  if (value instanceof ObjectId) return value;
  if (typeof value === 'string' && /^[a-f\d]{24}$/i.test(value)) return new ObjectId(value);
  throw new HttpError(400, `${label} invalide`);
}

/** Minuscules sans accents, pour chercher « ekaiser » et trouver « Ékaïser ». */
export function normalize(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function pagination(query, { defaultLimit = 48, maxLimit = 200 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function pageMeta({ page, limit }, total) {
  return {
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
    hasPrev: page > 1,
    hasNext: page * limit < total,
  };
}

/* ------------------------------------------------------------------ prix */

/**
 * Majoration appliquée au prix source pour obtenir la valeur retenue.
 *
 *   pc = p + (6 × p) / 10
 *
 * `p` est le prix relevé à la source (catalogue, scraping, saisie), `pc` la
 * valeur affichée et utilisée pour **toutes** les valorisations : carte, série,
 * collection, lots, doublons, inventaire.
 *
 * Le prix source est conservé dans `basePriceEur` : la majoration n'est donc
 * jamais appliquée deux fois, et un export rend bien le prix d'origine.
 */
export const PRICE_MARKUP = 6 / 10;

export function marketPrice(base) {
  if (base === null || base === undefined || base === '') return null;
  const p = Number(base);
  if (!Number.isFinite(p)) return null;
  return Math.round((p + (6 * p) / 10) * 100) / 100;
}

/** Instantané dénormalisé de la carte, stocké dans chaque ligne de collection. */
export function cardSnapshot(card) {
  return {
    name: card.name,
    searchName: card.searchName ?? normalize(card.name),
    number: card.number,
    index: card.index,
    rarity: card.rarity ?? null,
    illustrator: card.illustrator ?? null,
    priceEur: card.priceEur ?? null,
    basePriceEur: card.basePriceEur ?? null,
    image: card.image ?? null,
    remoteImage: card.remoteImage ?? null,
    versions: card.versions ?? [],
    setNumber: card.setNumber,
    seriesCode: card.seriesCode ?? null,
    seriesName: card.seriesName ?? null,
    categoryId: card.categoryId ?? null,
    goals: card.goals ?? [],
  };
}

/** Identifiant lisible d'une catégorie ou d'un compte : minuscules, chiffres, tirets. */
export const slugify = (s) => normalize(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Entier borné, avec valeur par défaut. */
export function clampInt(value, min, max, fallback) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/*
 * Couleurs de catalogue qu'on peut donner à une série : la couverture de son
 * classeur. Le serveur ne connaît que les clés — les couleurs elles-mêmes sont
 * décrites côté client (client/src/binderThemes.js), qui doit garder la même
 * liste.
 */
export const BINDER_THEMES = [
  'classique', 'ecarlate', 'ocean', 'foret', 'soleil', 'amethyste',
  'corail', 'glace', 'nuit', 'rose', 'ardoise', 'cuivre',
  'bordeaux', 'lagon', 'menthe', 'lavande', 'or', 'argent',
  'cuir', 'kraft', 'carbone', 'holo', 'denim', 'marbre',
];

/**
 * La couverture de chaque classeur d'une série (un classeur par niveau),
 * choisie par le collectionneur : `userSeries.covers = { "2": { theme, layout,
 * title, show } }`. Le classeur 1 prend sa couleur dans `userSeries.theme`, la
 * couleur de la série partout ailleurs.
 */
export const COVER_LAYOUTS = ['classique', 'bandeau', 'tranche', 'centre'];
export const COVER_FIELDS = ['serie', 'code', 'pourcentage', 'cartes', 'fois', 'valeur'];
export const COVER_TITLE_MAX = 40;

/** Couvertures : { niveau: { theme, layout, title, show } } ; null efface tout. */
export function parseCovers(raw) {
  if (raw === null) return {};
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new HttpError(400, '« covers » doit être un objet { niveau: couverture }');
  }
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    const level = Number(key);
    if (!Number.isInteger(level) || level < 1 || level > MAX_LEVELS) {
      throw new HttpError(400, `Classeur inconnu « ${String(key).slice(0, 10)} » : de 1 à ${MAX_LEVELS}`);
    }
    if (value === null) continue;
    if (typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, `Couverture du classeur ${level} invalide`);
    const cover = {};
    if (value.theme !== undefined && value.theme !== null && value.theme !== '') {
      if (!BINDER_THEMES.includes(String(value.theme))) throw new HttpError(400, `Couverture inconnue « ${String(value.theme).slice(0, 30)} »`);
      cover.theme = String(value.theme);
    }
    if (value.layout !== undefined && value.layout !== null && value.layout !== '') {
      if (!COVER_LAYOUTS.includes(String(value.layout))) throw new HttpError(400, `Mise en page inconnue « ${String(value.layout).slice(0, 30)} »`);
      cover.layout = String(value.layout);
    }
    if (typeof value.title === 'string' && value.title.trim()) cover.title = value.title.trim().slice(0, COVER_TITLE_MAX);
    if (value.show !== undefined && value.show !== null) {
      if (!Array.isArray(value.show)) throw new HttpError(400, '« show » doit être une liste');
      const unknown = value.show.find((f) => !COVER_FIELDS.includes(f));
      if (unknown !== undefined) throw new HttpError(400, `Information inconnue « ${String(unknown).slice(0, 30)} »`);
      cover.show = COVER_FIELDS.filter((f) => value.show.includes(f));
    }
    if (Object.keys(cover).length) out[level] = cover;
  }
  return out;
}

/**
 * Le booster d'une série : combien de cartes un lot d'ajout peut contenir avant
 * validation, et si une carte saisie deux fois compte deux fois. Réglé par
 * l'administration (par le propriétaire pour une série privée) ; une série sans
 * réglage accepte BOOSTER_MAX cartes, répétitions non comptées.
 */
export const BOOSTER_MAX = 50;

export function boosterOf(series) {
  const b = series?.booster;
  const size = Number.isInteger(b?.size) && b.size >= 1 && b.size <= BOOSTER_MAX ? b.size : BOOSTER_MAX;
  return { size, countRepeats: b?.countRepeats === true, custom: !!b };
}

/** { size, countRepeats } ; null revient au réglage par défaut. */
export function parseBooster(raw) {
  if (raw === null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new HttpError(400, '« booster » doit être { size, countRepeats }');
  const size = Number(raw.size);
  if (!Number.isInteger(size) || size < 1 || size > BOOSTER_MAX) {
    throw new HttpError(400, `Le booster doit compter de 1 à ${BOOSTER_MAX} cartes`);
  }
  return { size, countRepeats: raw.countRepeats === true };
}

/**
 * Ce qu'un lot pèse pour un booster : ses cartes différentes, ou tous ses
 * exemplaires si les répétitions comptent. `lines` = [{ cardId, quantity }].
 */
export function boosterLoad(lines, countRepeats) {
  if (countRepeats) return lines.reduce((sum, l) => sum + l.quantity, 0);
  return new Set(lines.map((l) => String(l.cardId))).size;
}

/**
 * Nombre maximum de fois qu'une même série peut être refaite. Borne les
 * boucles de niveaux, côté serveur comme côté affichage.
 */
export const MAX_LEVELS = 20;

/** Niveau demandé, ramené dans les bornes (1 par défaut). */
export function parseLevel(value) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_LEVELS, Math.max(1, n));
}

/**
 * Déduit les niveaux d'une série de l'histogramme des quantités.
 *
 * Un niveau N regroupe les cartes détenues au moins N fois : c'est exactement
 * « la série faite une Nᵉ fois ». Les exemplaires remplissent donc les niveaux
 * dans l'ordre — le premier exemplaire d'une carte va au niveau 1, le deuxième
 * au niveau 2 — sans qu'aucune affectation ne soit stockée. Les cartes déjà
 * saisies alimentent les niveaux sans migration.
 *
 * @param {{q:number, cards:number, value:number}[]} histogram
 * @param {number} total  nombre de cartes au catalogue de la série
 */
export function buildLevels(histogram, total) {
  const rows = (histogram ?? []).filter((h) => Number.isFinite(h?.q) && h.q > 0);
  const maxQ = rows.reduce((m, h) => Math.max(m, h.q), 0);
  const top = Math.max(1, Math.min(maxQ, MAX_LEVELS));
  const levels = [];

  for (let level = 1; level <= top; level += 1) {
    let owned = 0;
    let value = 0;
    for (const h of rows) {
      if (h.q >= level) {
        owned += h.cards;
        value += h.value ?? 0;
      }
    }
    levels.push({
      level,
      owned,
      missing: Math.max(0, total - owned),
      completion: total ? Math.round((owned / total) * 1000) / 10 : 0,
      valueEur: Math.round(value * 100) / 100,
    });
  }

  return levels;
}

/**
 * Met en forme les compteurs d'une série ou de la collection entière.
 *
 * Vocabulaire, volontairement sans ambiguïté — les deux égalités ci-dessous
 * sont vraies partout dans l'application :
 *
 *   ownedQty      = singles + duplicatedCopies
 *   ownedDistinct = singles + duplicatedCards
 *
 * - `ownedDistinct`    : cartes différentes possédées (sert à la progression)
 * - `ownedQty`         : exemplaires détenus, doublons compris
 * - `singles`          : cartes détenues en un seul exemplaire
 * - `duplicatedCards`  : cartes détenues en deux exemplaires ou plus
 * - `duplicatedCopies` : exemplaires de ces cartes, tous comptés
 *                        (une carte en 2 exemplaires en apporte 2, pas 1)
 * - `extraCopies`      : exemplaires au-delà du premier, donnée secondaire
 * - `levels`           : une entrée par fois où la série peut être faite
 *                        (niveau N = les cartes détenues au moins N fois)
 * - `goals`            : progression par objectif — set principal, master set,
 *                        master ultra set (goals.js)
 */
export function buildStats(raw) {
  const total = raw.total ?? 0;
  const ownedDistinct = raw.ownedDistinct ?? 0;
  const round = (v) => Math.round((v ?? 0) * 100) / 100;
  const levels = buildLevels(raw.histogram ?? [], total);

  return {
    ownedDistinct,
    levels,
    maxCopies: levels.length,
    ownedQty: raw.ownedQty ?? 0,
    singles: raw.singles ?? 0,
    duplicatedCards: raw.duplicatedCards ?? 0,
    duplicatedCopies: raw.duplicatedCopies ?? 0,
    extraCopies: raw.extraCopies ?? 0,
    missing: Math.max(0, total - ownedDistinct),
    completion: total ? Math.round((ownedDistinct / total) * 1000) / 10 : 0,
    valueEur: round(raw.valueEur),
    duplicatedValueEur: round(raw.duplicatedValueEur),
    catalogValueEur: round(raw.catalogValueEur),
    goals: raw.goals ?? {},
  };
}

/**
 * Analyse une référence saisie par l'utilisateur : « 51/103 », « 51 », « 103-51 »,
 * « DLR 51 » ou un nom de carte.
 */
export function parseCardRef(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { kind: 'empty' };

  let m = text.match(/^(\d{1,4})\s*[/\-:]\s*([A-Za-z0-9]{1,8})$/);
  if (m) return { kind: 'ref', index: Number(m[1]), setToken: m[2] };

  m = text.match(/^([A-Za-z]{2,6})\s*[-/ ]\s*(\d{1,4})$/);
  if (m) return { kind: 'code', code: m[1].toUpperCase(), index: Number(m[2]) };

  m = text.match(/^(\d{1,4})$/);
  if (m) return { kind: 'index', index: Number(m[1]) };

  return { kind: 'name', name: text };
}
