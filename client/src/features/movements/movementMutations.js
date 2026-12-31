import { useWrite } from '../../shared/query/useWrite.js';
import { movementsApi } from './movementsApi.js';

/** Une carte qui part, parfois une qui arrive. */
export const useMovementMutations = () => ({
  createMovement: useWrite((body) => movementsApi.create(body)),
  cancelMovement: useWrite(({ id }) => movementsApi.cancel(id)),
});
