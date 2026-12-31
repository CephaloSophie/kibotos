import { useWrite } from '../../shared/query/useWrite.js';
import { favoritesApi } from './favoritesApi.js';

export const useFavoriteMutations = () => ({
  assignFavorite: useWrite(({ favoriteId, cardId, remove }) => favoritesApi.assign(favoriteId, cardId, remove)),
  createFavorite: useWrite((body) => favoritesApi.create(body)),
  updateFavorite: useWrite(({ id, ...body }) => favoritesApi.update(id, body)),
  removeFavorite: useWrite(({ id }) => favoritesApi.remove(id)),
});
