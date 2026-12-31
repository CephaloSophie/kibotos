import { HttpError } from '../../../core/http/HttpError.js';

const MAX_CARDS = 5000;

const optional = (value) => value ?? null;

/** La position donnée, sinon celle que porte le numéro (« 007/103 »), sinon le rang dans la liste. */
function readIndex(raw, number, rank) {
  const index = Number(raw.index ?? raw.position);
  if (Number.isInteger(index) && index > 0) return index;
  const printed = number.match(/^(\d+)/);
  return printed ? Number(printed[1]) : rank;
}

/** Le JSON porte le prix source ; la valeur retenue en découle (+60 %). */
function readPrice(raw, index) {
  const price = raw.basePriceEur ?? raw.priceEur ?? raw.price ?? raw.valeur ?? null;
  if (price === null || price === '') return null;
  const value = Number(price);
  if (!Number.isFinite(value) || value < 0) throw new HttpError(400, `Carte ${index} : prix invalide`);
  return value;
}

function readCard(raw, index, number, setNumber) {
  const name = raw.name || raw.nom;
  if (!name) throw new HttpError(400, `Carte ${index} : « name » manquant`);
  return {
    index,
    number: number || `${String(index).padStart(3, '0')}/${setNumber}`,
    name: String(name).trim().slice(0, 160),
    rarity: optional(raw.rarity ?? raw.rarete),
    illustrator: optional(raw.illustrator ?? raw.illustrateur),
    priceEur: readPrice(raw, index),
    currency: raw.currency ?? 'EUR',
    versions: Array.isArray(raw.versions) ? raw.versions.map(String).slice(0, 20) : [],
    image: optional(raw.image),
    imageFile: optional(raw.imageFile),
    imageBase64: optional(raw.imageBase64 ?? raw.imageB64),
    remoteImage: optional(raw.remoteImage ?? raw.imageUrl),
    sourceUrl: optional(raw.sourceUrl),
    sourceId: optional(raw.sourceId),
    extra: optional(raw.extra),
  };
}

export function validateSeriesPayload(payload) {
  if (!payload || typeof payload !== 'object') throw new HttpError(400, 'JSON vide ou invalide');
  const s = payload.series ?? payload.serie ?? payload.set;
  if (!s || typeof s !== 'object') throw new HttpError(400, 'Clé « series » manquante');
  const setNumber = String(s.setNumber ?? s.number ?? s.printedTotal ?? '').trim();
  if (!setNumber) throw new HttpError(400, 'series.setNumber manquant (ex. "103")');
  if (!/^[A-Za-z0-9_-]{1,16}$/.test(setNumber)) {
    throw new HttpError(400, 'series.setNumber doit être court et alphanumérique (ex. "103")');
  }
  const cards = payload.cards ?? payload.cartes;
  if (!Array.isArray(cards) || !cards.length) throw new HttpError(400, 'Liste « cards » vide');
  if (cards.length > MAX_CARDS) throw new HttpError(400, `${MAX_CARDS} cartes maximum par série`);

  const seen = new Set();
  const cleaned = cards.map((raw, i) => {
    if (!raw || typeof raw !== 'object') throw new HttpError(400, `Carte ${i + 1} : objet attendu`);
    const number = String(raw.number ?? raw.numero ?? '').trim().slice(0, 40);
    const index = readIndex(raw, number, i + 1);
    if (seen.has(index)) throw new HttpError(400, `Carte en double à l'index ${index}`);
    seen.add(index);
    return readCard(raw, index, number, setNumber);
  });

  return { series: s, cards: cleaned, setNumber };
}
