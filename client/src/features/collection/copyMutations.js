import { useWrite } from '../../shared/query/useWrite.js';
import { collectionApi } from './collectionApi.js';

/** Ce qu'on possède : exemplaires, étiquettes, notes, ajout en masse, rechargement. */
export const useCopyMutations = () => ({
  increment: useWrite(({ cardId, delta = 1, acquiredAt, version }) => collectionApi.increment(cardId, delta, { acquiredAt, version })),
  updateCard: useWrite(({ cardId, ...body }) => collectionApi.update(cardId, body)),
  removeCard: useWrite(({ cardId }) => collectionApi.remove(cardId)),
  updateCopy: useWrite(({ cardId, copyId, ...body }) => collectionApi.updateCopy(cardId, copyId, body)),
  removeCopy: useWrite(({ cardId, copyId }) => collectionApi.removeCopy(cardId, copyId)),
  bulkAdd: useWrite((body) => collectionApi.bulk(body)),
  importCollection: useWrite(({ payload, mode }) => collectionApi.import(payload, mode)),
});
