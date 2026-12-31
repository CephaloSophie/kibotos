import { col } from '../../../core/database/collections.js';
import { Reply } from '../../../core/http/Reply.js';
import { slugFor } from '../../../core/text.js';
import { readImageAsBase64 } from '../../media/services/imageStorage.js';
import { loadVisibleSeries } from './loadSeries.js';

const exportedCard = (card) => ({
  index: card.index,
  number: card.number,
  name: card.name,
  rarity: card.rarity,
  illustrator: card.illustrator,
  // On exporte le prix *source* : la majoration est réappliquée à
  // l'import, donc un aller-retour ne la cumule jamais.
  priceEur: card.basePriceEur ?? card.priceEur,
  marketPriceEur: card.priceEur,
  currency: card.currency ?? 'EUR',
  versions: card.versions ?? [],
  image: card.image,
  remoteImage: card.remoteImage,
  sourceUrl: card.sourceUrl,
  sourceId: card.sourceId,
});

const exportedSeries = (series, category, totalCards) => ({
  category: category?.slug ?? null,
  setNumber: series.setNumber,
  code: series.code,
  name: series.name,
  language: series.language,
  printedTotal: series.printedTotal,
  totalCards,
  booster: series.booster ?? null,
  goals: series.goals ?? [],
  releaseDate: series.releaseDate,
  imageBaseDir: series.imageBaseDir,
  priceSource: series.priceSource,
  pricesUpdatedAt: series.pricesUpdatedAt,
  source: series.source,
});

/**
 * Exporte la série au format d'import — sert de modèle réutilisable.
 * ?images=base64 embarque les visuels dans le JSON (fichier plus lourd).
 */
export async function exportSeries({ user, params, query }) {
  const series = await loadVisibleSeries(params.id, user);
  const [rows, category] = await Promise.all([
    col.cards().find({ seriesId: series._id }).sort({ index: 1 }).toArray(),
    col.categories().findOne({ _id: series.categoryId }, { projection: { slug: 1 } }),
  ]);

  const cards = [];
  for (const row of rows) {
    // Un visuel absent n'empêche pas l'export : la carte part sans lui.
    const image = query.images === 'base64' ? await readImageAsBase64(row.image) : null;
    cards.push({ ...exportedCard(row), ...(image ? { imageBase64: image.dataUrl, imageFile: image.fileName } : {}) });
  }
  return Reply.download(`serie-${series.setNumber}-${slugFor(series.name)}.json`, {
    formatVersion: 1,
    series: exportedSeries(series, category, cards.length),
    cards,
  });
}
