import { useWrite } from '../../shared/query/useWrite.js';
import { batchesApi } from './batchesApi.js';

export const useBatchMutations = () => ({
  createBatch: useWrite((body) => batchesApi.create(body)),
  updateLine: useWrite(({ batchId, lineId, ...body }) => batchesApi.updateLine(batchId, lineId, body)),
  removeLine: useWrite(({ batchId, lineId }) => batchesApi.removeLine(batchId, lineId)),
  cancelBatch: useWrite(({ batchId }) => batchesApi.cancel(batchId)),
});
