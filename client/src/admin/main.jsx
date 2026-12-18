import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '@fontsource-variable/inter';
import '@fontsource-variable/outfit';
import '../index.css';
import '../templates/base.css';

import AdminApp from './AdminApp.jsx';
import { ToastProvider } from '../components/ui.jsx';
import { TemplateProvider } from '../templates/TemplateProvider.jsx';
import { AuthProvider } from '../auth.jsx';

/*
 * Espace d'administration : une application à part entière, servie sous
 * /admin. Elle partage avec celle des collectionneurs la session, les modèles
 * d'affichage et les composants de base — rien d'autre.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (n, err) => n < 1 && !(err?.status >= 400 && err?.status < 500),
      staleTime: 5_000,
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename="/admin">
        <TemplateProvider>
          <ToastProvider>
            <AuthProvider>
              <AdminApp />
            </AuthProvider>
          </ToastProvider>
        </TemplateProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
