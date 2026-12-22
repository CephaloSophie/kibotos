import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import SeriesList from './pages/SeriesList.jsx';
import MySeries from './pages/MySeries.jsx';
import SeriesDetail from './pages/SeriesDetail.jsx';
import Collection from './pages/Collection.jsx';
import Duplicates from './pages/Duplicates.jsx';
import Favorites from './pages/Favorites.jsx';
import Batches from './pages/Batches.jsx';
import Import from './pages/Import.jsx';
import Inventory from './pages/Inventory.jsx';
import Movements from './pages/Movements.jsx';
import Features from './pages/Features.jsx';
import Shop from './pages/Shop.jsx';
import Account from './pages/Account.jsx';
import Welcome from './pages/Welcome.jsx';
import { useAuth } from './auth.jsx';
import { Spinner } from './components/ui.jsx';

/**
 * Sans session : la vitrine, où l'on se connecte (page 0 du classeur), puis
 * retour à l'adresse demandée. Première connexion : le choix des collections.
 * Ensuite seulement, l'application.
 */
export default function App() {
  const { status, user, expired } = useAuth();
  if (status === 'loading') {
    return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6" /></div>;
  }
  if (status !== 'authed') return <VersLaVitrine expired={expired} />;
  if (!user.categoryIds?.length) return <Welcome />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/series" element={<SeriesList />} />
        <Route path="/mes-series" element={<MySeries />} />
        <Route path="/series/:id" element={<SeriesDetail />} />
        <Route path="/collection" element={<Collection />} />
        <Route path="/doublons" element={<Duplicates />} />
        <Route path="/inventaire" element={<Inventory />} />
        <Route path="/echanges" element={<Movements />} />
        <Route path="/favoris" element={<Favorites />} />
        <Route path="/historique" element={<Batches />} />
        <Route path="/import" element={<Import />} />
        <Route path="/fonctionnalites" element={<Features />} />
        <Route path="/boutique" element={<Shop />} />
        <Route path="/compte" element={<Account />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

/*
 * Toujours /decouvrir, jamais « / » : en développement, Vite sert l'application
 * à « / » quelle que soit la session, et l'on tournerait en rond.
 */
function VersLaVitrine({ expired }) {
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const params = new URLSearchParams();
    const suite = `${pathname}${search}${hash}`;
    if (suite !== '/') params.set('suite', suite);
    if (expired) params.set('expiree', '1');
    const requete = params.toString();
    window.location.replace(`/decouvrir${requete ? `?${requete}` : ''}${requete ? '#entrer' : ''}`);
  }, [expired]);
  return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6" /></div>;
}
