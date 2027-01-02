import { Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../features/account/AuthProvider.jsx';
import { Spinner } from '../shared/ui/Spinner.jsx';
import { RedirectToShowcase } from './RedirectToShowcase.jsx';
import { Layout } from './layout/Layout.jsx';
import { PAGES, preloadPages } from './pages.js';

/** Le temps qu'un écran arrive. */
const Attente = ({ plein = false }) => (
  <div className={`grid place-items-center ${plein ? 'min-h-dvh' : 'min-h-[60vh]'}`}><Spinner className="size-6" /></div>
);

/**
 * Sans session : la vitrine, où l'on se connecte (page 0 du classeur), puis
 * retour à l'adresse demandée. Première connexion : le choix des collections.
 * Ensuite seulement, l'application.
 */
export function App() {
  const { status, user, expired } = useAuth();
  const connecte = status === 'authed';
  useEffect(() => { if (connecte) preloadPages(); }, [connecte]);

  if (status === 'loading') return <Attente plein />;
  if (!connecte) return <RedirectToShowcase expired={expired} />;
  if (!user.categoryIds?.length) return <Suspense fallback={<Attente plein />}><PAGES.Welcome /></Suspense>;

  return (
    <Layout>
      <Suspense fallback={<Attente />}>
        <Routes>
          <Route path="/" element={<PAGES.Dashboard />} />
          <Route path="/series" element={<PAGES.SeriesList />} />
          <Route path="/mes-series" element={<PAGES.MySeries />} />
          <Route path="/series/:id" element={<PAGES.SeriesDetail />} />
          <Route path="/collection" element={<PAGES.Collection />} />
          <Route path="/doublons" element={<PAGES.Duplicates />} />
          <Route path="/carnet" element={<PAGES.Tradebook />} />
          <Route path="/inventaire" element={<PAGES.Inventory />} />
          <Route path="/echanges" element={<PAGES.Movements />} />
          <Route path="/favoris" element={<PAGES.Favorites />} />
          <Route path="/historique" element={<PAGES.Batches />} />
          <Route path="/import" element={<PAGES.Import />} />
          <Route path="/fonctionnalites" element={<PAGES.Features />} />
          <Route path="/boutique" element={<PAGES.Shop />} />
          <Route path="/compte" element={<PAGES.Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
