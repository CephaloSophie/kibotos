import { useWrite } from '../../shared/query/useWrite.js';
import { bindersApi } from './bindersApi.js';

/** Un geste de rangement : déplacer une carte, laisser une pochette vide, commencer une page neuve. */
export const useArrangeBinder = () => useWrite(({ seriesId, ...move }) => bindersApi.arrange(seriesId, move));
