import { useWrite } from '../../shared/query/useWrite.js';
import { inventoryApi } from './inventoryApi.js';

/** Pointage physique. */
export const useInventoryMutations = () => ({
  openSession: useWrite((body) => inventoryApi.openSession(body)),
  countLine: useWrite(({ id, lineId, counted }) => inventoryApi.countLine(id, lineId, counted)),
  confirmRest: useWrite(({ id }) => inventoryApi.confirmRest(id)),
  closeSession: useWrite(({ id, ...body }) => inventoryApi.closeSession(id, body)),
  abandonSession: useWrite(({ id }) => inventoryApi.abandonSession(id)),
});
