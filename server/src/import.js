import path from 'node:path';
import AdmZip from 'adm-zip';
import { ObjectId } from 'mongodb';
import { col } from './db.js';
import { HttpError, cardSnapshot, marketPrice, normalize, parseBooster, slugify } from './lib.js';
import { actorOf } from './audit.js';
import {
  checkImageBuffer, decodeBase64Image, imageBaseDirFor, safeFileName, writeSeriesImage,
} from './images.js';
import { refreshSeriesCatalog } from './user-stats.js';
import { assertGoalsMatch, parseGoals } from './goals.js';

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);
const MAX_CARDS = 5000;
const MAX_ZIP_BYTES = 1024 * 1024 * 1024;

/** Index du contenu d'un zip : nom de base normalisé -> entrée. */
function indexZip(buffer) {
  const zip = new AdmZip(buffer);
  const map = new Map();
  let total = 0;
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory) continue;
    const base = path.basename(entry.entryName);
    if (!IMAGE_EXT.has(path.extname(base).toLowerCase())) continue;
    // Taille annoncée avant décompression : une archive piégée (« zip bomb »)
    // est refusée sans être dépliée.
    total += entry.header.size ?? 0;
    if (total > MAX_ZIP_BYTES) throw new HttpError(413, 'Archive d\'images trop lourde une fois décompressée');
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

function lookupZip(zipIndex, card) {
  if (!zipIndex) return null;
  const candidates = [
    card.imageFile,
    card.image && path.basename(card.image),
    `${String(card.index).padStart(3, '0')}.jpg`,
    `${String(card.index).padStart(3, '0')}`,
    `${card.index}`,
    card.number && String(card.number).replace('/', '-'),
    card.name && slugify(card.name),
  ].filter(Boolean);
  for (const c of candidates) {
    const hit = zipIndex.get(normalize(path.basename(String(c))));
    if (hit) return hit;
  }
  return null;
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
    const priceNum = price === null || price === '' ? null : Number(price);
    if (priceNum !== null && (!Number.isFinite(priceNum) || priceNum < 0)) {
      throw new HttpError(400, `Carte ${index} : prix invalide`);
    }
    return {
      index,
      number: number || `${String(index).padStart(3, '0')}/${setNumber}`,
      name: String(raw.name ?? raw.nom).trim().slice(0, 160),
      rarity: raw.rarity ?? raw.rarete ?? null,
      illustrator: raw.illustrator ?? raw.illustrateur ?? null,
      priceEur: priceNum,
      currency: raw.currency ?? 'EUR',
      versions: Array.isArray(raw.versions) ? raw.versions.map(String).slice(0, 20) : [],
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
 *
 * @param {object} payload    JSON au format modèle
 * @param {Buffer|null} zipBuffer  archive d'images optionnelle
 * @param {'merge'|'replace'} mode
 * @param {object} opts
 *   - ownerId     null pour le catalogue, l'id du collectionneur pour une série privée
 *   - categoryId  catégorie de la série (obligatoire)
 *   - actor       compte qui importe (signature des modifications)
 *   - status      statut d'une série **créée** par l'import ('draft', 'published'…)
 *   - guard(existing)  vérifie les droits sur une série existante, avant toute écriture
 */
export async function importSeries(payload, zipBuffer = null, mode = 'merge', opts = {}) {
  const { ownerId = null, categoryId, actor = null, status = 'published', guard } = opts;
  if (!categoryId) throw new HttpError(400, 'Choisissez la catégorie de la série');

  const { series: meta, cards, setNumber } = validateSeriesPayload(payload);
  const goals = meta.goals !== undefined ? parseGoals(meta.goals) : null;
  const language = String(meta.language ?? meta.langue ?? 'FR').toUpperCase().slice(0, 5);
  const zipIndex = zipBuffer ? indexZip(zipBuffer) : null;
  const signature = actorOf(actor);
  const now = new Date();

  const key = { ownerId, categoryId, setNumber, language };
  const existing = await col.series().findOne(key);
  if (guard) await guard(existing);
  if (goals) {
    const kept = existing ? await col.cards().find({ seriesId: existing._id }, { projection: { index: 1, versions: 1 } }).toArray() : [];
    assertGoalsMatch(goals, [...cards, ...kept]);
  }

  if (!existing && ownerId) {
    const { config } = await import('./config.js');
    const owned = await col.series().countDocuments({ ownerId });
    if (owned >= config.maxPrivateSeries()) {
      throw new HttpError(409, `Limite de ${config.maxPrivateSeries()} séries privées atteinte`);
    }
  }

  // La série existe d'abord : ses visuels vont dans son propre dossier.
  const seriesId = existing?._id ?? new ObjectId();
  const imageBaseDir = existing?.imageBaseDir ?? imageBaseDirFor({ ownerId, seriesId });
  const target = { _id: seriesId, imageBaseDir };

  const report = { imagesWritten: 0, imagesFromZip: 0, imagesFromBase64: 0, imagesMissing: [] };

  // 1. Visuels : base64 et zip sont vérifiés puis écrits, le reste garde son chemin.
  for (const card of cards) {
    const stem = card.imageFile ?? String(card.index).padStart(3, '0');
    let relative = null;

    if (card.imageBase64) {
      const { buf, ext } = decodeBase64Image(card.imageBase64, `Carte ${card.number}`);
      relative = await writeSeriesImage(target, stem, buf, ext);
      report.imagesWritten++;
      report.imagesFromBase64++;
    } else {
      const entry = lookupZip(zipIndex, card);
      if (entry) {
        const buf = entry.getData();
        const ext = checkImageBuffer(buf, `Carte ${card.number}`);
        relative = await writeSeriesImage(target, path.basename(entry.entryName), buf, ext);
        report.imagesWritten++;
        report.imagesFromZip++;
      } else if (card.image && !ownerId) {
        // Chemin déjà présent dans public/ (séries historiques, données de départ).
        const clean = String(card.image).replace(/^\/+/, '');
        relative = clean.startsWith('images/') ? clean : `${imageBaseDir}/${safeFileName(clean)}`;
      } else if (!card.remoteImage) {
        report.imagesMissing.push(card.number);
      }
    }
    card.image = relative;
    delete card.imageBase64;
    delete card.imageFile;
  }

  // 2. Logo éventuel.
  let logo = typeof meta.logo === 'string' && !/^data:/.test(meta.logo) && !ownerId ? meta.logo : null;
  const logoData = typeof meta.logo === 'object' && meta.logo?.base64 ? meta.logo.base64
    : typeof meta.logo === 'string' && /^data:/.test(meta.logo) ? meta.logo : null;
  if (logoData) {
    const { buf, ext } = decodeBase64Image(logoData, 'Logo');
    logo = await writeSeriesImage(target, '_logo', buf, ext);
  }

  // 3. Série.
  const seriesDoc = {
    code: String(meta.code ?? setNumber).toUpperCase().slice(0, 16),
    name: String(meta.name ?? meta.nom ?? `Série ${setNumber}`).trim().slice(0, 120),
    printedTotal: Number(meta.printedTotal ?? meta.total ?? setNumber) || cards.length,
    // Absent du fichier : le réglage déjà en place n'est pas écrasé.
    ...(meta.booster !== undefined ? { booster: parseBooster(meta.booster) } : {}),
    ...(goals ? { goals } : {}),
    releaseDate: meta.releaseDate && !Number.isNaN(new Date(meta.releaseDate).getTime()) ? new Date(meta.releaseDate) : null,
    ...(logo ? { logo } : {}),
    priceSource: meta.priceSource ?? null,
    pricesUpdatedAt: meta.pricesUpdatedAt ? new Date(meta.pricesUpdatedAt) : now,
    source: meta.source ?? null,
    updatedAt: now,
    updatedBy: signature,
  };

  const published = !!ownerId || (existing?.status ?? status) === 'published';
  const series = await col.series().findOneAndUpdate(
    { _id: seriesId },
    {
      $set: seriesDoc,
      $setOnInsert: {
        ...key,
        imageBaseDir,
        notes: meta.notes ?? null,
        status: ownerId ? 'published' : status,
        totalCards: cards.length,
        catalogValueEur: 0,
        createdAt: now,
        createdBy: signature,
        ...(published ? { publishedAt: now, publishedBy: signature } : {}),
        ...(logo ? {} : { logo: null }),
      },
    },
    { upsert: true, returnDocument: 'after' },
  );

  // 4. Mode « remplacer » : les cartes absentes du fichier sortent du catalogue,
  // sauf celles qu'un collectionneur possède — on ne casse pas une collection.
  let keptOwned = 0;
  if (existing && mode === 'replace') {
    const wanted = new Set(cards.map((c) => c.index));
    const absent = await col.cards().find({ seriesId, index: { $nin: [...wanted] } }, { projection: { _id: 1 } }).toArray();
    if (absent.length) {
      const owned = new Set((await col.items().distinct('cardId', { cardId: { $in: absent.map((a) => a._id) } })).map(String));
      keptOwned = owned.size;
      const removable = absent.filter((a) => !owned.has(String(a._id))).map((a) => a._id);
      if (removable.length) await col.cards().deleteMany({ _id: { $in: removable } });
    }
  }

  // 5. Cartes (upsert en masse) : elles portent catégorie, propriétaire et
  // visibilité de leur série, pour être cherchées sans jointure.
  const ops = cards.map((card) => {
    const doc = {
      seriesId,
      categoryId,
      ownerId,
      published,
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
      ...(card.image || !existing ? { image: card.image } : {}),
      remoteImage: card.remoteImage,
      sourceUrl: card.sourceUrl,
      sourceId: card.sourceId,
      extra: card.extra,
      updatedAt: now,
      updatedBy: signature,
    };
    return {
      updateOne: {
        filter: { seriesId, index: card.index },
        update: { $set: doc, $setOnInsert: { createdAt: now, createdBy: signature } },
        upsert: true,
      },
    };
  });

  for (let i = 0; i < ops.length; i += 500) {
    await col.cards().bulkWrite(ops.slice(i, i + 500), { ordered: false });
  }

  // 6. Les instantanés gardés dans les collections suivent la carte, pour
  // tous les collectionneurs qui la possèdent.
  await syncItemSnapshots(seriesId);
  await refreshSeriesCatalog(seriesId);

  const fresh = await col.series().findOne({ _id: seriesId });
  return {
    seriesId,
    series: fresh,
    cardsImported: cards.length,
    mode,
    created: !existing,
    keptOwned,
    ...report,
  };
}

/** Recopie l'état courant des cartes d'une série dans les collections. */
export async function syncItemSnapshots(seriesId, cardIds = null) {
  const owned = await col.items().distinct('cardId', cardIds ? { cardId: { $in: cardIds } } : { seriesId });
  if (!owned.length) return 0;
  const cards = await col.cards().find({ _id: { $in: owned } }).toArray();
  const now = new Date();
  const ops = cards.map((c) => ({
    updateMany: {
      filter: { cardId: c._id },
      update: { $set: { card: cardSnapshot(c), categoryId: c.categoryId ?? null, updatedAt: now } },
    },
  }));
  for (let i = 0; i < ops.length; i += 500) {
    await col.items().bulkWrite(ops.slice(i, i + 500), { ordered: false });
  }
  return ops.length;
}
