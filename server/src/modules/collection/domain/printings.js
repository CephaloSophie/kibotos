import { HttpError } from '../../../core/http/HttpError.js';

/**
 * Tirages d'une carte : « Standard », « Reverse », un tampon… Chaque exemplaire
 * peut porter le sien (`copies[].version`). Un exemplaire dont on n'a rien dit
 * vaut le **premier** tirage de sa carte, la carte ordinaire : deux exemplaires
 * sans précision ne font donc jamais une reverse.
 */
const oldestFirst = (a, b) => a.acquiredAt - b.acquiredAt;

export const printingOf = (copy, cardVersions) => copy.version ?? cardVersions?.[0] ?? '';

/** { Standard: 2, Reverse: 1 } ; vide pour une carte sans tirages connus. */
export function countPrintings(copies, cardVersions) {
  const counts = {};
  for (const copy of copies ?? []) {
    const printing = printingOf(copy, cardVersions);
    if (printing) counts[printing] = (counts[printing] ?? 0) + 1;
  }
  return counts;
}

/** `versions` d'un export : le tirage de chaque exemplaire, dans l'ordre des dates ; absent si aucun n'est précisé. */
export const exportedPrintings = (copies) => ((copies ?? []).some((copy) => copy.version)
  ? { versions: copies.map((copy) => copy.version ?? null) }
  : {});

/** Ce qu'un exemplaire porte d'un tirage relu : rien si la carte ne l'a pas (ou plus). */
export const knownPrinting = (version, cardVersions) => ((cardVersions ?? []).includes(version) ? { version } : {});

/** Un tirage de cette carte (« Reverse »), ou null : non précisé, la carte ordinaire. */
export function parseVersion(raw, card) {
  if (raw === undefined || raw === null || raw === '') return null;
  const version = String(raw);
  if (!(card.versions ?? []).includes(version)) {
    const known = (card.versions ?? []).join(', ');
    throw new HttpError(400, `« ${card.name} » n'existe pas en « ${version.slice(0, 40)} »${known ? ` : ${known}` : ''}`);
  }
  return version;
}

/** `{ Reverse: 1 }`, contrôlé : des tirages de cette carte, et pas plus d'exemplaires qu'il n'y en a. */
function parseWanted(wanted, card, available) {
  if (!wanted || typeof wanted !== 'object' || Array.isArray(wanted)) {
    throw new HttpError(400, '« versions » doit être un objet { tirage: nombre }');
  }
  const counts = new Map(Object.entries(wanted).map(([name, raw]) => {
    const count = Number(raw);
    if (!Number.isInteger(count) || count < 0 || count > 999) throw new HttpError(400, `${name} : nombre entier attendu`);
    return [parseVersion(name, card), count];
  }));
  const asked = [...counts.values()].reduce((a, b) => a + b, 0);
  if (asked > available) {
    throw new HttpError(400, `Vous n'avez que ${available} exemplaire(s) de cette carte, ${asked} demandés`);
  }
  return counts;
}

/**
 * Dit combien d'exemplaires détenus sont de tel tirage : `{ Reverse: 1 }`.
 * Les tirages non cités gardent ce qui reste. Un exemplaire déjà du bon tirage
 * n'est pas touché ; s'il en faut d'autres : les plus récents non précisés
 * d'abord, puis ceux d'un tirage qui en a trop.
 */
export function assignVersions(copies, card, wanted) {
  const counts = parseWanted(wanted, card, copies.length);
  const next = copies.slice().sort(oldestFirst).map((copy) => ({ ...copy }));
  const left = new Map(counts);
  const free = [];
  for (const copy of next) {
    const printing = printingOf(copy, card.versions);
    if (left.get(printing) > 0) left.set(printing, left.get(printing) - 1);
    else free.push(copy);
  }
  free.sort((a, b) => Number(Boolean(a.version)) - Number(Boolean(b.version)) || oldestFirst(b, a));
  for (const [version, count] of left) {
    for (const copy of free.splice(0, count)) copy.version = version;
  }
  // Ce qui n'est pas pris et portait un tirage compté redevient « non précisé ».
  for (const copy of free) if (counts.has(copy.version)) copy.version = null;
  return next;
}

/**
 * Sépare les exemplaires qu'on garde de ceux qu'on cède, **en commençant par
 * les plus récents**. Quand des tirages sont précisés, on cède d'abord un
 * tirage détenu en double : donner une carte ne fait pas perdre la reverse
 * d'un master set tant qu'il reste une carte ordinaire en trop.
 *
 * `version` : on a dit lequel part. `movementId` : ceux qu'un mouvement avait
 * fait entrer partent d'abord, quand on l'annule.
 */
export function splitCopies(copies, cardVersions, quantity, { version = null, movementId = null } = {}) {
  const kept = (copies ?? []).slice().sort(oldestFirst);
  const nameOf = (copy) => printingOf(copy, cardVersions);
  const held = new Map();
  for (const copy of kept) held.set(nameOf(copy), (held.get(nameOf(copy)) ?? 0) + 1);

  const preferences = [
    (copy) => movementId !== null && String(copy.movementId) === String(movementId),
    (copy) => (version === null ? held.get(nameOf(copy)) > 1 : nameOf(copy) === version),
    () => true,
  ];
  const removed = [];
  while (removed.length < quantity && kept.length) {
    const next = preferences.map((prefers) => kept.findLastIndex(prefers)).find((i) => i >= 0);
    const [gone] = kept.splice(next, 1);
    held.set(nameOf(gone), held.get(nameOf(gone)) - 1);
    removed.unshift(gone);
  }
  return { kept, removed };
}
