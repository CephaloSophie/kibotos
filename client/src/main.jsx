import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '@fontsource-variable/inter';
import '@fontsource-variable/outfit';
import './index.css';
// Après index.css : la mécanique commune puis, via le registre, les jetons de
// chaque modèle — ils l'emportent sur les valeurs par défaut de @theme.
import './templates/base.css';

import App from './App.jsx';
import { ToastProvider } from './components/ui.jsx';
import { TemplateProvider } from './templates/TemplateProvider.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5_000,
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <TemplateProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </TemplateProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
