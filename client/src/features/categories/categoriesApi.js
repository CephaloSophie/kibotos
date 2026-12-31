import { request } from '../../shared/api/client.js';

export const categoriesApi = {
  list: () => request('/categories'),
};
