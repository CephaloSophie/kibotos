export const COLLECTION_FORMAT = 'pokedex-collection/1';
export const COLLECTION_FORMAT_PREFIX = 'pokedex-collection/';
const SUPPORTED_MAJOR = [1];
const MAX_CARDS = 50000;
export const MAX_QTY = 999;
const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isDate = (v) => typeof v === 'string' && !Number.isNaN(new Date(v).getTime());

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

const isTextList = (value) => Array.isArray(value) && value.every((v) => typeof v === 'string');

/** Le fichier se déclare, et a la bonne forme : sinon on ne lit même pas ses cartes. */
function assertCollectionFile(payload) {
  if (!isPlainObject(payload)) throw formatError(['Le fichier doit contenir un objet JSON.'], payload);

  const { format, cards } = payload;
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
  if (!Array.isArray(cards)) throw formatError(['La clé « cards » doit être un tableau.'], payload);
  if (cards.length > MAX_CARDS) throw formatError([`${MAX_CARDS} cartes maximum par fichier (reçu ${cards.length}).`], payload);
}

function readRef(raw) {
  if (typeof raw.ref === 'string' && raw.ref.trim()) return raw.ref.trim();
  return raw.number && raw.setNumber ? `${raw.number}/${raw.setNumber}` : null;
}

function quantityProblem(quantity) {
  if (typeof quantity !== 'number' || !Number.isInteger(quantity)) return '« quantity » doit être un entier.';
  if (quantity < 1 || quantity > MAX_QTY) return `« quantity » doit aller de 1 à ${MAX_QTY} (reçu ${quantity}).`;
  return null;
}

function datesProblem(dates) {
  if (dates === undefined || dates === null) return null;
  if (!Array.isArray(dates)) return '« acquiredAt » doit être un tableau de dates ISO.';
  const bad = dates.find((d) => !isDate(d));
  if (bad === undefined && !dates.includes(undefined)) return null;
  return `date illisible ${String(JSON.stringify(bad)).slice(0, 30)} — attendu "2026-12-13" ou ISO complet.`;
}

const isPrintingList = (value) => Array.isArray(value) && value.every((v) => v === null || typeof v === 'string');
const TEXT_LISTS = { tags: 'étiquettes', favorites: 'listes de favoris' };
const textProblems = (raw) => [
  ...Object.entries(TEXT_LISTS)
    .filter(([key]) => raw[key] != null && !isTextList(raw[key]))
    .map(([key, label]) => `« ${key} » doit être un tableau de textes (${label}).`),
  ...(raw.versions != null && !isPrintingList(raw.versions) ? ['« versions » doit être un tableau, un tirage (ou null) par exemplaire.'] : []),
  ...(raw.note != null && typeof raw.note !== 'string' ? ['« note » doit être un texte.'] : []),
];

/** Une carte du fichier : ce qu'on en garde, ce qui la fait refuser, ce qu'il faut signaler. */
function readCard(raw) {
  if (!isPlainObject(raw)) return { problems: [' : objet attendu.'] };
  const ref = readRef(raw);
  if (!ref) return { problems: [' : « ref » manquante (par exemple "001/103"), ou « number » + « setNumber ».'] };

  const quantity = raw.quantity ?? 1;
  const refused = quantityProblem(quantity) ?? datesProblem(raw.acquiredAt);
  if (refused) return { problems: [` (${ref}) : ${refused}`] };

  const tooManyDates = (raw.acquiredAt?.length ?? 0) > quantity;
  const text = (value) => (typeof value === 'string' ? value : undefined);
  return {
    problems: textProblems(raw).map((problem) => ` (${ref}) : ${problem}`),
    warnings: tooManyDates
      ? [` (${ref}) : ${raw.acquiredAt.length} dates pour ${quantity} exemplaire(s) — les dates en trop sont ignorées.`]
      : [],
    entry: {
      ref,
      setNumber: text(raw.setNumber),
      category: text(raw.category),
      quantity,
      acquiredAt: tooManyDates ? raw.acquiredAt.slice(0, quantity) : raw.acquiredAt,
      notes: Array.isArray(raw.notes) ? raw.notes : undefined,
      versions: Array.isArray(raw.versions) ? raw.versions : undefined,
      tags: Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 20) : undefined,
      favorites: Array.isArray(raw.favorites) ? raw.favorites.map(String) : undefined,
      note: text(raw.note),
    },
  };
}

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
  assertCollectionFile(payload);
  const errors = [];
  const warnings = [];
  if (payload.favorites != null && !Array.isArray(payload.favorites)) {
    errors.push('cards : « favorites » doit être un tableau de listes de favoris.');
  }
  if (payload.series != null && !Array.isArray(payload.series)) errors.push('« series » doit être un tableau.');

  const byRef = new Map();
  payload.cards.forEach((raw, i) => {
    const at = `cards[${i}]`;
    const { problems, warnings: notes = [], entry } = readCard(raw);
    errors.push(...problems.map((problem) => at + problem));
    warnings.push(...notes.map((note) => at + note));
    if (!entry) return;
    const twin = byRef.get(entry.ref.toLowerCase());
    if (twin) {
      warnings.push(`${at} : « ${entry.ref} » apparaît plusieurs fois — les quantités sont additionnées.`);
      twin.quantity = Math.min(MAX_QTY, twin.quantity + entry.quantity);
    } else {
      byRef.set(entry.ref.toLowerCase(), entry);
    }
  });

  if (errors.length) throw formatError(errors, payload);
  return { entries: [...byRef.values()], warnings };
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
