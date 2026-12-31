import { normalize } from '../../../core/text.js';

const numberIn = (text) => Number(text.replace(/[^0-9]/g, ''));
const padded = (n) => String(n).padStart(3, '0');

/**
 * Index des cartes par tout ce qu'un fichier peut écrire pour les désigner :
 * numéro imprimé, « 1/103 », « 103-001 », nom. Une clé préfixée par la
 * catégorie (`pokemon|001/103`) sert quand le fichier la précise.
 *
 * @param slugOf  (categoryId) → identifiant court de la catégorie
 */
export function indexCards(cards, slugOf) {
  const byRef = new Map();
  for (const card of cards) {
    const number = String(card.number ?? '');
    const bare = number.split('/')[0];
    const slug = slugOf(card.categoryId);
    const names = [
      number,
      `${bare}/${card.setNumber}`,
      `${String(Number(bare) || bare)}/${card.setNumber}`,
      `${card.setNumber}-${bare}`,
      normalize(`${card.name}/${card.setNumber}`),
    ];
    for (const name of names.map((n) => n.toLowerCase())) {
      byRef.set(name, card);
      if (slug) byRef.set(`${slug}|${name}`, card);
    }
  }
  return byRef;
}

/** Les écritures possibles d'une référence, de la plus fidèle à la plus tolérante. */
function spellings(ref, defaultSet) {
  const raw = String(ref ?? '').trim().toLowerCase();
  if (!raw) return [];
  const found = [raw];
  if (raw.includes('/')) {
    const [number, set] = raw.split('/');
    const n = numberIn(number);
    if (n) found.push(`${padded(n)}/${set}`);
  } else if (defaultSet) {
    const n = numberIn(raw);
    found.push(`${raw}/${defaultSet}`);
    if (n) found.push(`${padded(n)}/${defaultSet}`, `${n}/${defaultSet}`);
  }
  return [...found.map((s) => s.toLowerCase()), normalize(defaultSet ? `${ref}/${defaultSet}` : String(ref))];
}

/** La carte que désigne une référence, en s'aidant de la série par défaut ; null si aucune. */
export function resolveRef(byRef, ref, defaultSet, category = null) {
  const candidates = spellings(ref, defaultSet);
  // La catégorie précisée l'emporte : « 001/103 » de Pokémon, pas celui d'un autre jeu.
  const prefixed = category ? candidates.map((key) => `${String(category).toLowerCase()}|${key}`) : [];
  const key = [...prefixed, ...candidates].find((k) => byRef.has(k));
  return key === undefined ? null : byRef.get(key);
}
