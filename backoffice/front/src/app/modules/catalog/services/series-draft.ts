import type { SeriesDraft } from '../models/series-draft.model';
import type { Series } from '../models/series.model';

export const draftOf = (s: Series | null): SeriesDraft => ({
  name: s?.name ?? '',
  setNumber: s?.setNumber ?? '',
  code: s?.code ?? '',
  language: s?.language ?? 'FR',
  categoryId: s?.categoryId ?? '',
  releaseDate: s?.releaseDate?.slice(0, 10) ?? '',
  printedTotal: s?.printedTotal ?? null,
  boosterSize: s?.booster?.size ?? null,
  boosterRepeats: s?.booster?.countRepeats ?? false,
  source: s?.source ?? '',
  priceSource: s?.priceSource ?? '',
  notes: s?.notes ?? '',
});
