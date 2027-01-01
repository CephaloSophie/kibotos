import { useQuery } from '@tanstack/react-query';
import { readBook } from './domain/readBook.js';
import { tradebookApi } from './tradebookApi.js';

export const useTradebook = () => useQuery({
  queryKey: ['tradebook'],
  queryFn: async () => {
    const { data } = await tradebookApi.summary();
    return readBook(data, await tradebookApi.cards(data.map((series) => series.id)));
  },
});
