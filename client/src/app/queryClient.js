import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Pas de nouvel essai sur un refus : 401, 403 et 404 ne changeront pas.
      retry: (n, err) => n < 1 && !(err?.status >= 400 && err?.status < 500),
      staleTime: 5_000,
    },
  },
});
