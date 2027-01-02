import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';

import '@fontsource-variable/inter';
import '@fontsource-variable/outfit';
import '../styles/index.css';
// Après index.css : la mécanique commune puis, via le registre, les jetons de
// chaque modèle — ils l'emportent sur les valeurs par défaut de @theme.
import '../templates/base.css';

import { AuthProvider } from '../features/account/AuthProvider.jsx';
import { ToastProvider } from '../shared/ui/ToastProvider.jsx';
import { TemplateProvider } from '../templates/TemplateProvider.jsx';
import { App } from './App.jsx';
import { UnhandledRefusals } from './UnhandledRefusals.jsx';
import { reloadWhenOutdated } from './pages.js';
import { queryClient } from './queryClient.js';

reloadWhenOutdated();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <TemplateProvider>
          <ToastProvider>
            <UnhandledRefusals />
            <AuthProvider>
              <App />
            </AuthProvider>
          </ToastProvider>
        </TemplateProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
