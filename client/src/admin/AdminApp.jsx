import { Navigate, Route, Routes } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../auth.jsx';
import Login from '../pages/Login.jsx';
import { Button, Spinner } from '../components/ui.jsx';
import { AdminLayout } from './AdminLayout.jsx';
import Overview from './pages/Overview.jsx';
import Reviews from './pages/Reviews.jsx';
import SeriesAdmin from './pages/SeriesAdmin.jsx';
import SeriesEditor from './pages/SeriesEditor.jsx';
import Categories from './pages/Categories.jsx';
import Users from './pages/Users.jsx';
import Audit from './pages/Audit.jsx';

export default function AdminApp() {
  const { status, can } = useAuth();

  if (status === 'loading') {
    return <div className="grid min-h-dvh place-items-center"><Spinner className="size-6" /></div>;
  }
  if (status !== 'authed') return <Login />;
  if (!can('admin.access')) {
    return (
      <div className="relative z-10 grid min-h-dvh place-items-center px-4 text-center">
        <div className="max-w-sm">
          <ShieldAlert className="mx-auto size-10 text-[var(--text-3)]" />
          <h1 className="mt-3 font-display text-xl font-semibold">Accès réservé</h1>
          <p className="mt-1 text-[0.86rem] text-muted">
            L'administration est ouverte aux contributeurs et aux administrateurs de Kibôtos.
          </p>
          <Button as="a" href="/" variant="primary" className="mt-5">Retour à ma collection</Button>
        </div>
      </div>
    );
  }

  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/validations" element={<Reviews />} />
        <Route path="/series" element={<SeriesAdmin />} />
        <Route path="/series/:id" element={<SeriesEditor />} />
        <Route path="/categories" element={<Categories />} />
        {can('user.manage') && <Route path="/comptes" element={<Users />} />}
        <Route path="/journal" element={<Audit />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AdminLayout>
  );
}
