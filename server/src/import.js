import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import AdmZip from 'adm-zip';
import { col } from './db.js';
import { HttpError, cardSnapshot, marketPrice, normalize, refreshSeriesStats } from './lib.js';

export const PUBLIC_DIR = path.resolve(import.meta.dirname, '../../public');
const IMAGES_DIR = path.join(PUBLIC_DIR, 'images');
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);

const slug = (s) => normalize(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Nom de fichier sûr : pas d'échappement hors du dossier de la série. */
function safeFileName(name) {
  const base = path.basename(String(name).replace(/\\/g, '/'));
  if (!base || base === '.' || base === '..') return null;
  return base.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120);
}

export function decodeBase64(value) {
  const str = String(value);
  const m = str.match(/^data:([\w/+.-]+);base64,(.*)$/s);
  const payload = m ? m[2] : str;
  const mime = m ? m[1] : null;
  const buf = Buffer.from(payload.replace(/\s/g, ''), 'base64');
  if (!buf.length) throw new HttpError(400, 'Image base64 illisible');
  const ext = mime === 'image/png' ? '.png'
    : mime === 'image/webp' ? '.webp'
    : mime === 'image/avif' ? '.avif'
    : mime === 'image/gif' ? '.gif'
    : '.jpg';
  return { buf, ext };
}

/**
 * Écrit un visuel fourni en base64 dans le dossier de la série et renvoie son
 * chemin relatif, utilisable tel quel par le client.
 */
export async function saveSeriesImage(setNumber, fileName, base64) {
  const dirName = safeFileName(setNumber) || 'divers';
  const targetDir = path.join(IMAGES_DIR, dirName);
  await mkdir(targetDir, { recursive: true });

  const { buf, ext } = decodeBase64(base64);
  const file = safeFileName(fileName ? `${fileName}${ext}` : `carte${ext}`) || `carte${ext}`;
  await writeFile(path.join(targetDir, file), buf);
  return `images/${dirName}/${file}`;
}

/** Index du contenu d'un zip : nom de base normalisé -> entrée. */
function indexZip(buffer) {
  const zip = new AdmZip(buffer);
  const map = new Map();
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory) continue;
    const base = path.basename(entry.entryName);
    if (!IMAGE_EXT.has(path.extname(base).toLowerCase())) continue;
    const key = normalize(base);
    map.set(key, entry);
    // Permet de retrouver « 001.jpg » par « 001 », « 1 » ou « 001/103 ».
    const stem = key.replace(/\.[^.]+$/, '');
    if (!map.has(stem)) map.set(stem, entry);
    const num = stem.match(/(\d{1,4})\s*$/);
    if (num && !map.has(String(Number(num[1])))) map.set(String(Number(num[1])), entry);
  }
  return map;
}

function lookupZip(zipIndex, card, setNumber) {
  if (!zipIndex) return null;
  const candidates = [
    card.imageFile,
    card.image && path.basename(card.image),
    `${String(card.index).padStart(3, '0')}.jpg`,
    `${String(card.index).padStart(3, '0')}`,
    `${card.index}`,
    card.number && String(card.number).replace('/', '-'),
    card.name && `${slug(card.name)}`,
  ].filter(Boolean);
  for (const c of candidates) {
    const hit = zipIndex.get(normalize(path.basename(String(c))));
    if (hit) return hit;
  }
  return null;
}

function validate(payload) {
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

  const seen = new Set();
  const cleaned = cards.map((raw, i) => {
    const number = String(raw.number ?? raw.numero ?? '').trim();
    let index = Number(raw.index ?? raw.position);
    if (!Number.isInteger(index) || index <= 0) {
      const m = number.match(/^(\d+)/);
      index = m ? Number(m[1]) : i + 1;
    }
    if (seen.has(index)) throw new HttpError(400, `Carte en double à l'index ${index}`);
    seen.add(index);
    if (!raw.name && !raw.nom) throw new HttpError(400, `Carte ${index} : « name » manquant`);
    // Le JSON porte le prix source ; la valeur retenue en découle (+60 %).
    const price = raw.basePriceEur ?? raw.priceEur ?? raw.price ?? raw.valeur ?? null;
    return {
      index,
      number: number || `${String(index).padStart(3, '0')}/${setNumber}`,
      name: String(raw.name ?? raw.nom).trim(),
      rarity: raw.rarity ?? raw.rarete ?? null,
      illustrator: raw.illustrator ?? raw.illustrateur ?? null,
      priceEur: price === null || price === '' ? null : Number(price),
      currency: raw.currency ?? 'EUR',
      versions: Array.isArray(raw.versions) ? raw.versions.map(String) : [],
      image: raw.image ?? null,
      imageFile: raw.imageFile ?? null,
      imageBase64: raw.imageBase64 ?? raw.imageB64 ?? null,
      remoteImage: raw.remoteImage ?? raw.imageUrl ?? null,
      sourceUrl: raw.sourceUrl ?? null,
      sourceId: raw.sourceId ?? null,
      extra: raw.extra ?? null,
    };
  });

  return { series: s, cards: cleaned, setNumber };
}

/**
 * Importe (ou met à jour) une série complète.
 * @param {object} payload   JSON au format modèle
 * @param {Buffer|null} zipBuffer  archive d'images optionnelle
 * @param {'merge'|'replace'} mode
 */
export async function importSeries(payload, zipBuffer = null, mode = 'merge') {
  const { series: meta, cards, setNumber } = validate(payload);
  const language = String(meta.language ?? meta.langue ?? 'FR').toUpperCase().slice(0, 5);
  const zipIndex = zipBuffer ? indexZip(zipBuffer) : null;

  const dirName = safeFileName(setNumber) || 'divers';
  const targetDir = path.join(IMAGES_DIR, dirName);
  await mkdir(targetDir, { recursive: true });

  const now = new Date();
  const report = { imagesWritten: 0, imagesFromZip: 0, imagesFromBase64: 0, imagesMissing: [] };

  // 1. Images : base64 et zip sont écrits sur le disque, le reste garde son chemin.
  for (const card of cards) {
    const fallbackName = `${String(card.index).padStart(3, '0')}`;
    let relative = null;

    if (card.imageBase64) {
      const { buf, ext } = decodeBase64(card.imageBase64);
      const file = safeFileName(card.imageFile || `${fallbackName}${ext}`) || `${fallbackName}${ext}`;
      await writeFile(path.join(targetDir, file), buf);
      relative = `images/${dirName}/${file}`;
      report.imagesWritten++;
      report.imagesFromBase64++;
    } else {
      const entry = lookupZip(zipIndex, card, setNumber);
      if (entry) {
        const file = safeFileName(path.basename(entry.entryName)) || `${fallbackName}.jpg`;
        await writeFile(path.join(targetDir, file), entry.getData());
        relative = `images/${dirName}/${file}`;
        report.imagesWritten++;
        report.imagesFromZip++;
      } else if (card.image) {
        const clean = String(card.image).replace(/^\/+/, '');
        relative = clean.startsWith('images/') ? clean : `images/${dirName}/${safeFileName(clean)}`;
      } else if (card.remoteImage) {
        relative = null;
      } else {
        report.imagesMissing.push(card.number);
      }
    }
    card.image = relative;
    delete card.imageBase64;
    delete card.imageFile;
  }

  // 2. Logo éventuel.
  let logo = meta.logo ?? null;
  if (logo && typeof logo === 'object' && logo.base64) {
    const { buf, ext } = decodeBase64(logo.base64);
    const file = `_logo${ext}`;
    await writeFile(path.join(targetDir, file), buf);
    logo = `images/${dirName}/${file}`;
  } else if (typeof logo === 'string' && /^data:/.test(logo)) {
    const { buf, ext } = decodeBase64(logo);
    const file = `_logo${ext}`;
    await writeFile(path.join(targetDir, file), buf);
    logo = `images/${dirName}/${file}`;
  }

  // 3. Série.
  const seriesDoc = {
    setNumber,
    language,
    code: String(meta.code ?? setNumber).toUpperCase(),
    name: String(meta.name ?? meta.nom ?? `Série ${setNumber}`).trim(),
    printedTotal: Number(meta.printedTotal ?? meta.total ?? setNumber) || cards.length,
    totalCards: cards.length,
    releaseDate: meta.releaseDate ? new Date(meta.releaseDate) : null,
    logo,
    imageBaseDir: `images/${dirName}`,
    priceSource: meta.priceSource ?? null,
    pricesUpdatedAt: meta.pricesUpdatedAt ? new Date(meta.pricesUpdatedAt) : now,
    source: meta.source ?? null,
    notes: meta.notes ?? null,
    updatedAt: now,
  };

  const existing = await col.series().findOne({ setNumber, language });
  if (existing && mode === 'replace') {
    await col.cards().deleteMany({ seriesId: existing._id });
  }

  const { value: series } = await col.series().findOneAndUpdate(
    { setNumber, language },
    {
      $set: seriesDoc,
      $setOnInsert: { tracked: false, trackedAt: null, createdAt: now },
    },
    { upsert: true, returnDocument: 'after', includeResultMetadata: true },
  );

  // 4. Cartes (upsert en masse).
  const ops = cards.map((card) => {
    const doc = {
      seriesId: series._id,
      setNumber,
      seriesCode: series.code,
      seriesName: series.name,
      language,
      index: card.index,
      number: card.number,
      name: card.name,
      searchName: normalize(card.name),
      rarity: card.rarity,
      illustrator: card.illustrator,
      basePriceEur: Number.isFinite(card.priceEur) ? card.priceEur : null,
      priceEur: marketPrice(card.priceEur),
      currency: card.currency,
      versions: card.versions,
      image: card.image,
      remoteImage: card.remoteImage,
      sourceUrl: card.sourceUrl,
      sourceId: card.sourceId,
      extra: card.extra,
      updatedAt: now,
    };
    return {
      updateOne: {
        filter: { seriesId: series._id, index: card.index },
        update: { $set: doc, $setOnInsert: { createdAt: now } },
        upsert: true,
      },
    };
  });

  for (let i = 0; i < ops.length; i += 500) {
    await col.cards().bulkWrite(ops.slice(i, i + 500), { ordered: false });
  }

  // 5. Re-synchronise les instantanés déjà présents dans la collection.
  const owned = await col.items().find({ seriesId: series._id }, { projection: { cardId: 1 } }).toArray();
  if (owned.length) {
    const freshCards = await col.cards()
      .find({ _id: { $in: owned.map((o) => o.cardId) } })
      .toArray();
    const byId = new Map(freshCards.map((c) => [String(c._id), c]));
    const syncOps = owned
      .filter((o) => byId.has(String(o.cardId)))
      .map((o) => ({
        updateOne: {
          filter: { _id: o._id },
          update: { $set: { card: cardSnapshot(byId.get(String(o.cardId))), updatedAt: now } },
        },
      }));
    for (let i = 0; i < syncOps.length; i += 500) {
      await col.items().bulkWrite(syncOps.slice(i, i + 500), { ordered: false });
    }
  }

  const stats = await refreshSeriesStats(series._id);

  return {
    seriesId: series._id,
    series: { ...series, ...seriesDoc, stats },
    cardsImported: cards.length,
    mode,
    created: !existing,
    ...report,
  };
}
