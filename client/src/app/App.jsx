import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../features/account/AuthProvider.jsx';
import { Account } from '../features/account/pages/Account.jsx';
import { Welcome } from '../features/account/pages/Welcome.jsx';
import { Batches } from '../features/batches/pages/Batches.jsx';
import { Dashboard } from '../features/board/pages/Dashboard.jsx';
import { Collection } from '../features/collection/pages/Collection.jsx';
import { Duplicates } from '../features/collection/pages/Duplicates.jsx';
import { Shop } from '../features/economy/pages/Shop.jsx';
import { Favorites } from '../features/favorites/pages/Favorites.jsx';
import { Features } from '../features/guide/pages/Features.jsx';
import { Import } from '../features/imports/pages/Import.jsx';
import { Inventory } from '../features/inventory/pages/Inventory.jsx';
import { Movements } from '../features/movements/pages/Movements.jsx';
import { MySeries } from '../features/series/pages/MySeries.jsx';
import { SeriesDetail } from '../features/series/pages/SeriesDetail.jsx';
import { SeriesList } from '../features/series/pages/SeriesList.jsx';
import { Tradebook } from '../features/tradebook/pages/Tradebook.jsx';
import { Spinner } from '../shared/ui/Spinner.jsx';
import { RedirectToShowcase } from './RedirectToShowcase.jsx';
import { Layout } from './layout/Layout.jsx';

/**
 * Sans session : la vitrine, où l'on se connecte (page 0 du classeur), puis
 * retour à l'adresse demandée. Première connexion : le choix des collections.
 * Ensuite seulement, l'application.
 */
export function App() {
  const { status, user, expired } = useAuth();
  if (status === 'loading') {
    return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6" /></div>;
  }
  if (status !== 'authed') return <RedirectToShowcase expired={expired} />;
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
        <Route path="/carnet" element={<Tradebook />} />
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
