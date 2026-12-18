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
import Account from './pages/Account.jsx';
import Login from './pages/Login.jsx';
import Welcome from './pages/Welcome.jsx';
import { useAuth } from './auth.jsx';
import { Spinner } from './components/ui.jsx';

/**
 * Sans session : l'écran de connexion. Première connexion : le choix des
 * collections. Ensuite seulement, l'application.
 */
export default function App() {
  const { status, user } = useAuth();
  if (status === 'loading') {
    return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6" /></div>;
  }
  if (status !== 'authed') return <Login />;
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
        <Route path="/compte" element={<Account />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
