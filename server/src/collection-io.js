import { ObjectId } from 'mongodb';
import { col } from './db.js';
import { cardSnapshot, normalize, recomputeAllSeriesStats } from './lib.js';

export const COLLECTION_FORMAT = 'pokedex-collection/1';
export const COLLECTION_FORMAT_PREFIX = 'pokedex-collection/';
const SUPPORTED_MAJOR = [1];
const MAX_CARDS = 50000;
const MAX_QTY = 999;


/* ------------------------------------------------------------- export */

/**
 * Instantané portable de la collection : ce que vous possédez, vos listes de
 * favoris, vos étiquettes et les séries suivies. Les cartes sont désignées par
 * leur référence lisible (« 001/103 »), jamais par un identifiant de base, pour
 * qu'un export reste valable après un réimport des séries.
 */
export async function exportCollection() {
  const [series, favorites, items] = await Promise.all([
    col.series().find({}, { projection: { setNumber: 1, name: 1, language: 1, tracked: 1 } }).toArray(),
    col.favorites().find({}).sort({ createdAt: 1 }).toArray(),
    col.items().find({}).sort({ setNumber: 1, 'card.index': 1 }).toArray(),
  ]);

  const favName = new Map(favorites.map((f) => [String(f._id), f.name]));

  return {
    format: COLLECTION_FORMAT,
    exportedAt: new Date().toISOString(),
    counts: {
      cards: items.length,
      copies: items.reduce((s, i) => s + (i.quantity ?? 0), 0),
    },
    series: series.map((s) => ({
      setNumber: s.setNumber,
      name: s.name,
      language: s.language ?? 'FR',
      tracked: !!s.tracked,
    })),
    favorites: favorites.map((f) => ({
      name: f.name, emoji: f.emoji ?? null, color: f.color ?? null,
    })),
    cards: items.map((i) => ({
      ref: `${i.card?.number ?? ''}`.includes('/')
        ? i.card.number
        : `${i.card?.number ?? ''}/${i.setNumber}`,
      setNumber: i.setNumber,
      name: i.card?.name ?? null,
      quantity: i.quantity ?? 0,
      acquiredAt: (i.copies ?? []).map((c) => new Date(c.acquiredAt).toISOString()),
      notes: (i.copies ?? []).map((c) => c.note ?? null),
      tags: i.tags ?? [],
      favorites: (i.favoriteIds ?? []).map((id) => favName.get(String(id))).filter(Boolean),
      note: i.note ?? null,
    })),
  };
}

/* ------------------------------------------------------------- import */

/** `001/103`, `001`, `DLR-001`, avec quantité facultative (`x5`, `×5`, ` 5`). */
export function parseBulkText(text) {
  // On numérote d'après les lignes réelles du texte : un rapport qui renvoie
  // « ligne 11 » doit désigner la onzième ligne de la zone de saisie.
  return String(text ?? '')
    .split('\n')
    .flatMap((row, i) => row.split(/[,;]/).map((raw) => ({ raw: raw.trim(), line: i + 1 })))
    .filter((l) => l.raw)
    .map(({ raw, line }) => {
      const m = raw.match(/^(.*?)(?:\s*[x×*]\s*(\d{1,3})|\s+(\d{1,3}))?$/i);
      const ref = (m?.[1] ?? raw).trim();
      const qty = Number(m?.[2] ?? m?.[3] ?? 1);
      return { ref, quantity: Math.max(1, Math.min(MAX_QTY, qty || 1)), line };
    })
    .filter((l) => l.ref);
}

/** Toutes les cartes d'une série, indexées par numéro et par nom normalisé. */
async function cardIndexFor(setNumbers) {
  const series = await col.series()
    .find(setNumbers?.length ? { setNumber: { $in: setNumbers } } : {})
    .project({ setNumber: 1 })
    .toArray();
  const ids = series.map((s) => s._id);
  const cards = await col.cards().find({ seriesId: { $in: ids } }).toArray();

  const byRef = new Map();
  for (const c of cards) {
    const num = String(c.number ?? '');
    const bare = num.split('/')[0];
    byRef.set(`${num}`.toLowerCase(), c);
    byRef.set(`${bare}/${c.setNumber}`.toLowerCase(), c);
    byRef.set(`${String(Number(bare) || bare)}/${c.setNumber}`.toLowerCase(), c);
    byRef.set(`${c.setNumber}-${bare}`.toLowerCase(), c);
    byRef.set(normalize(`${c.name}/${c.setNumber}`), c);
  }
  return byRef;
}

/** Résout une référence, en s'aidant de la série par défaut si elle est seule. */
function resolveRef(byRef, ref, defaultSet) {
  const raw = String(ref ?? '').trim().toLowerCase();
  if (!raw) return null;
  const candidates = [raw];
  if (!raw.includes('/') && defaultSet) {
    candidates.push(`${raw}/${defaultSet}`.toLowerCase());
    const n = Number(raw.replace(/[^0-9]/g, ''));
    if (n) {
      candidates.push(`${String(n).padStart(3, '0')}/${defaultSet}`.toLowerCase());
      candidates.push(`${n}/${defaultSet}`.toLowerCase());
    }
  }
  if (raw.includes('/')) {
    const [num, set] = raw.split('/');
    const n = Number(num.replace(/[^0-9]/g, ''));
    if (n) candidates.push(`${String(n).padStart(3, '0')}/${set}`.toLowerCase());
  }
  candidates.push(normalize(defaultSet ? `${ref}/${defaultSet}` : String(ref)));
  for (const key of candidates) {
    const hit = byRef.get(key);
    if (hit) return hit;
  }
  return null;
}

/**
 * Charge des cartes possédées dans la collection.
 *
 * @param entries  [{ ref, quantity, acquiredAt?, tags?, favorites?, note? }]
 * @param mode     'merge'   : s'ajoute à l'existant (quantités cumulées)
 *                 'replace' : la collection est remplacée par ce contenu
 *                 'set'     : fixe la quantité des cartes citées, garde le reste
 */
export async function importCollectionEntries(entries, {
  mode = 'merge', defaultSet = null, favorites = [], batchNote = null,
} = {}) {
  const list = (entries ?? []).filter((e) => e && e.ref);

  // « replace » vide la collection même si le contenu reçu est vide :
  // c'est ainsi qu'on repart d'une collection propre.
  if (mode === 'replace') {
    await col.items().deleteMany({});
    await col.batches().deleteMany({});
    if (!list.length) {
      await recomputeAllSeriesStats();
      return { added: 0, copies: 0, unknown: [], mode };
    }
  }
  if (!list.length) return { added: 0, copies: 0, unknown: [], mode };

  const sets = [...new Set(list.map((e) => e.setNumber).filter(Boolean))];
  const byRef = await cardIndexFor(sets.length ? sets : null);

  // Listes de favoris : on crée celles qui manquent, on réutilise les autres.
  const favDocs = await col.favorites().find({}).toArray();
  const favByName = new Map(favDocs.map((f) => [normalize(f.name), f]));
  for (const f of favorites) {
    if (!f?.name || favByName.has(normalize(f.name))) continue;
    const doc = {
      name: f.name,
      emoji: f.emoji ?? '★',
      color: f.color ?? '#f5b301',
      createdAt: new Date(),
    };
    const { insertedId } = await col.favorites().insertOne(doc);
    favByName.set(normalize(f.name), { _id: insertedId, ...doc });
  }

  const unknown = [];
  const resolved = [];
  for (const e of list) {
    const card = resolveRef(byRef, e.ref, e.setNumber ?? defaultSet);
    if (!card) { unknown.push(e.line ? `ligne ${e.line} : ${e.ref}` : e.ref); continue; }
    resolved.push({ ...e, card });
  }
  if (!resolved.length) return { added: 0, copies: 0, unknown, mode };

  const existing = await col.items()
    .find({ cardId: { $in: resolved.map((r) => r.card._id) } })
    .toArray();
  const byCard = new Map(existing.map((i) => [String(i.cardId), i]));

  const batchId = new ObjectId();
  const now = new Date();
  const ops = [];
  const batchLines = [];
  let copies = 0;

  for (const r of resolved) {
    const qty = Math.max(1, Math.min(999, Number(r.quantity) || 1));
    const dates = Array.isArray(r.acquiredAt) && r.acquiredAt.length
      ? r.acquiredAt.map((d) => new Date(d)).filter((d) => !Number.isNaN(d.getTime()))
      : [];
    const notes = Array.isArray(r.notes) ? r.notes : [];
    const lineId = new ObjectId();

    const fresh = Array.from({ length: qty }, (_, k) => ({
      _id: new ObjectId(),
      acquiredAt: dates[k] ?? dates[dates.length - 1] ?? now,
      note: notes[k] ?? null,
      batchId,
      lineId,
    }));

    const prev = byCard.get(String(r.card._id));
    const kept = mode === 'set' ? [] : (prev?.copies ?? []);
    const all = [...kept, ...fresh].sort((a, b) => a.acquiredAt - b.acquiredAt);

    const favIds = (r.favorites ?? [])
      .map((n) => favByName.get(normalize(n))?._id)
      .filter(Boolean);
    const tags = [...new Set([...(prev?.tags ?? []), ...(r.tags ?? [])])];

    copies += qty;
    // Même forme que les lots saisis à la main : l'historique sait les relire,
    // les corriger et les annuler.
    batchLines.push({
      _id: lineId,
      cardId: r.card._id,
      seriesId: r.card.seriesId,
      quantity: qty,
      acquiredAt: fresh[0].acquiredAt,
      note: r.note ?? null,
      previousQuantity: prev?.quantity ?? 0,
      wasNew: !prev,
      card: cardSnapshot(r.card),
    });

    ops.push({
      updateOne: {
        filter: { cardId: r.card._id },
        update: {
          $set: {
            cardId: r.card._id,
            seriesId: r.card.seriesId,
            setNumber: r.card.setNumber,
            card: cardSnapshot(r.card),
            copies: all,
            quantity: all.length,
            firstAcquiredAt: all[0].acquiredAt,
            lastAcquiredAt: all[all.length - 1].acquiredAt,
            tags,
            note: r.note ?? prev?.note ?? null,
            updatedAt: now,
            ...(favIds.length
              ? { favoriteIds: [...new Set([...(prev?.favoriteIds ?? []), ...favIds].map(String))].map((s) => new ObjectId(s)) }
              : {}),
          },
          $setOnInsert: { createdAt: now, ...(favIds.length ? {} : { favoriteIds: [] }) },
        },
        upsert: true,
      },
    });
  }

  for (let i = 0; i < ops.length; i += 500) {
    await col.items().bulkWrite(ops.slice(i, i + 500), { ordered: false });
  }

  // Un lot unique, donc l'import reste annulable depuis l'historique.
  await col.batches().insertOne({
    _id: batchId,
    createdAt: now,
    note: batchNote ?? `Import de ${resolved.length} carte(s)`,
    source: 'import',
    lines: batchLines,
    totals: {
      lines: batchLines.length,
      copies,
      newCards: batchLines.filter((l) => l.wasNew).length,
      valueEur: Math.round(batchLines.reduce(
        (s, l) => s + (l.card.priceEur ?? 0) * l.quantity, 0,
      ) * 100) / 100,
    },
  });

  await recomputeAllSeriesStats();
  return { added: resolved.length, copies, unknown, mode, batchId: String(batchId) };
}

/* ------------------------------------------------------- validation du format */

const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isDate = (v) => typeof v === 'string' && !Number.isNaN(new Date(v).getTime());

/**
 * Contrôle strict d'un fichier de cartes possédées.
 *
 * Le fichier doit se déclarer : `"format": "pokedex-collection/1"`. Sans cette
 * ligne on refuse, plutôt que de deviner — c'est ce qui évite d'écraser une
 * collection avec un fichier qui n'en est pas un (un export de série, par
 * exemple, a la même extension).
 *
 * @returns { entries, warnings } — jette une erreur détaillée si le fichier
 *          n'est pas conforme ; rien n'est écrit dans ce cas.
 */
export function validateCollectionPayload(payload) {
  const errors = [];
  const warnings = [];

  if (!isPlainObject(payload)) {
    throw formatError(['Le fichier doit contenir un objet JSON.'], payload);
  }

  const format = payload.format;
  if (typeof format !== 'string' || !format.startsWith(COLLECTION_FORMAT_PREFIX)) {
    throw formatError([
      `Format manquant ou inconnu${format ? ` : « ${String(format).slice(0, 40)} »` : ''}.`,
      `Ajoutez «\u00a0"format": "${COLLECTION_FORMAT}"\u00a0» en tête du fichier.`,
      "Un export de série (« pokedex-series/… ») s'importe depuis l'onglet « Une série ».",
    ], payload);
  }
  const major = Number(format.slice(COLLECTION_FORMAT_PREFIX.length).split('.')[0]);
  if (!SUPPORTED_MAJOR.includes(major)) {
    throw formatError([
      `Version de format non gérée : ${format}.`,
      `Versions acceptées : ${SUPPORTED_MAJOR.map((v) => COLLECTION_FORMAT_PREFIX + v).join(', ')}.`,
    ], payload);
  }

  if (!Array.isArray(payload.cards)) {
    throw formatError(['La clé « cards » doit être un tableau.'], payload);
  }
  if (payload.cards.length > MAX_CARDS) {
    throw formatError([`${MAX_CARDS} cartes maximum par fichier (reçu ${payload.cards.length}).`], payload);
  }
  if (payload.favorites != null && !Array.isArray(payload.favorites)) {
    errors.push('cards : « favorites » doit être un tableau de listes de favoris.');
  }
  if (payload.series != null && !Array.isArray(payload.series)) {
    errors.push('« series » doit être un tableau.');
  }

  const entries = [];
  const seen = new Map();

  payload.cards.forEach((raw, i) => {
    const at = `cards[${i}]`;
    if (!isPlainObject(raw)) { errors.push(`${at} : objet attendu.`); return; }

    const ref = typeof raw.ref === 'string' && raw.ref.trim()
      ? raw.ref.trim()
      : (raw.number && raw.setNumber ? `${raw.number}/${raw.setNumber}` : null);
    if (!ref) {
      errors.push(`${at} : « ref » manquante (par exemple "001/103"), ou « number » + « setNumber ».`);
      return;
    }

    let quantity = raw.quantity ?? 1;
    if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
      errors.push(`${at} (${ref}) : « quantity » doit être un entier.`); return;
    }
    if (quantity < 1 || quantity > MAX_QTY) {
      errors.push(`${at} (${ref}) : « quantity » doit aller de 1 à ${MAX_QTY} (reçu ${quantity}).`); return;
    }

    let acquiredAt = raw.acquiredAt;
    if (acquiredAt != null) {
      if (!Array.isArray(acquiredAt)) {
        errors.push(`${at} (${ref}) : « acquiredAt » doit être un tableau de dates ISO.`); return;
      }
      const bad = acquiredAt.filter((d) => !isDate(d));
      if (bad.length) {
        errors.push(`${at} (${ref}) : date illisible ${JSON.stringify(bad[0]).slice(0, 30)} — attendu "2026-12-13" ou ISO complet.`);
        return;
      }
      if (acquiredAt.length > quantity) {
        warnings.push(`${at} (${ref}) : ${acquiredAt.length} dates pour ${quantity} exemplaire(s) — les dates en trop sont ignorées.`);
        acquiredAt = acquiredAt.slice(0, quantity);
      }
    }

    for (const [key, label] of [['tags', 'étiquettes'], ['favorites', 'listes de favoris']]) {
      const v = raw[key];
      if (v != null && (!Array.isArray(v) || v.some((x) => typeof x !== 'string'))) {
        errors.push(`${at} (${ref}) : « ${key} » doit être un tableau de textes (${label}).`);
      }
    }
    if (raw.note != null && typeof raw.note !== 'string') {
      errors.push(`${at} (${ref}) : « note » doit être un texte.`);
    }

    const key = ref.toLowerCase();
    if (seen.has(key)) {
      warnings.push(`${at} : « ${ref} » apparaît plusieurs fois — les quantités sont additionnées.`);
      seen.get(key).quantity = Math.min(MAX_QTY, seen.get(key).quantity + quantity);
      return;
    }

    const entry = {
      ref,
      setNumber: typeof raw.setNumber === 'string' ? raw.setNumber : undefined,
      quantity,
      acquiredAt,
      notes: Array.isArray(raw.notes) ? raw.notes : undefined,
      tags: Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 20) : undefined,
      favorites: Array.isArray(raw.favorites) ? raw.favorites.map(String) : undefined,
      note: typeof raw.note === 'string' ? raw.note : undefined,
    };
    seen.set(key, entry);
    entries.push(entry);
  });

  if (errors.length) throw formatError(errors, payload);
  return { entries, warnings };
}

/** Erreur lisible : les 12 premiers problèmes, et le nombre restant. */
function formatError(messages, payload) {
  const shown = messages.slice(0, 12);
  const rest = messages.length - shown.length;
  const err = new Error(
    `Fichier refusé (${messages.length} problème${messages.length > 1 ? 's' : ''}) :\n`
    + shown.map((m) => `• ${m}`).join('\n')
    + (rest > 0 ? `\n• … et ${rest} autre(s).` : ''),
  );
  err.details = messages;
  err.received = isPlainObject(payload) ? Object.keys(payload).slice(0, 12) : typeof payload;
  return err;
}

/** Modèle minimal, proposé au téléchargement depuis l'application. */
export function collectionTemplate() {
  return {
    format: COLLECTION_FORMAT,
    exportedAt: new Date().toISOString(),
    favorites: [{ name: 'Pépites', emoji: '✨', color: '#f5b301' }],
    series: [{ setNumber: '103', name: 'Règne Delta', language: 'FR', tracked: true }],
    cards: [
      {
        ref: '001/103',
        quantity: 2,
        acquiredAt: ['2026-01-15', '2026-03-02'],
        tags: ['échange'],
        favorites: ['Pépites'],
        note: 'une note libre, facultative',
      },
      { ref: '051/103', quantity: 1 },
      { number: '138/103', setNumber: '103', quantity: 3 },
    ],
  };
}

/** Charge un fichier de cartes possédées, après contrôle strict du format. */
export async function importCollectionPayload(payload, { mode = 'merge' } = {}) {
  const { entries, warnings } = validateCollectionPayload(payload);

  const result = await importCollectionEntries(entries, {
    mode,
    favorites: payload.favorites ?? [],
    batchNote: `Import de collection du ${new Date().toLocaleDateString('fr-FR')}`,
  });

  // Rétablit le suivi des séries tel qu'il était à l'export.
  for (const s of payload.series ?? []) {
    if (!s?.setNumber) continue;
    await col.series().updateOne({ setNumber: s.setNumber }, { $set: { tracked: !!s.tracked } });
  }
  return { ...result, warnings };
}
