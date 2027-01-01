import { useWrite } from '../../shared/query/useWrite.js';
import { seriesApi } from './seriesApi.js';

export const useSeriesMutations = () => ({
  trackSeries: useWrite(({ seriesId, tracked }) => seriesApi.update(seriesId, { tracked })),
  /** Surnom, nombre de fois, noms de niveaux, format de classeur. */
  updateSeries: useWrite(({ seriesId, ...body }) => seriesApi.update(seriesId, body)),
  setBinders: useWrite((body) => seriesApi.setBinders(body)),
  createCustomSeries: useWrite((body) => seriesApi.createCustom(body)),
  addCustomCard: useWrite(({ seriesId, ...body }) => seriesApi.addCard(seriesId, body)),
  deleteSeries: useWrite(({ seriesId }) => seriesApi.remove(seriesId)),
});
