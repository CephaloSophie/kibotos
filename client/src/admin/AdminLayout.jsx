import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, Boxes, ClipboardList, FolderTree, Inbox, LayoutDashboard, LogOut, Moon, Sun, Users as UsersIcon,
} from 'lucide-react';
import { useAuth } from '../auth.jsx';
import { useTheme } from '../hooks.js';
import { Button, cx } from '../components/ui.jsx';
import { adminApi } from './adminApi.js';
import { VERSION } from '../version.js';

/**
 * Coquille de l'administration. Elle ne ressemble pas à l'application des
 * collectionneurs, exprès : on sait toujours de quel côté on est.
 */
export function AdminLayout({ children }) {
  const { user, can, logout } = useAuth();
  const [theme, toggleTheme] = useTheme();
  const pending = useQuery({
    queryKey: ['admin', 'reviews', 'count'],
    queryFn: () => adminApi.reviews.list({ box: 'assigned', status: 'pending', limit: 1 }),
    refetchInterval: 60_000,
  });
  const waiting = pending.data?.pendingForMe ?? 0;

  const items = [
    { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
    { to: '/validations', label: 'À valider', icon: Inbox, badge: waiting },
    { to: '/series', label: 'Séries', icon: Boxes },
    { to: '/categories', label: 'Catégories', icon: FolderTree },
    ...(can('user.manage') ? [{ to: '/comptes', label: 'Comptes', icon: UsersIcon }] : []),
    { to: '/journal', label: 'Journal', icon: ClipboardList },
  ];

  const link = ({ isActive }) => cx(
    'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-[0.86rem] font-medium transition-colors',
    isActive
      ? 'bg-[var(--tpl-selected-bg)] text-[var(--tpl-selected-fg)] shadow-[inset_0_0_0_1px_var(--tpl-selected-border)]'
      : 'text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text-1)]',
  );

  return (
    <div className="relative z-10 min-h-dvh lg:pl-64">
      {/* Ordinateur : colonne fixe. Petit écran : bandeau défilant. */}
      <aside className="border-b border-[var(--line)] bg-[var(--surface-1)] lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2.5 px-4 py-3 lg:px-5 lg:py-5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--text-1)] font-display text-lg font-bold text-[var(--surface-0)]">
            K
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-[0.98rem] font-semibold leading-tight">Kibôtos</div>
            <div className="truncate text-[0.7rem] font-semibold uppercase tracking-wider text-faint">
              Administration · <span className="tabular-nums">{VERSION}</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Changer de thème" className="lg:hidden">
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 hide-scrollbar lg:flex-1 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="Administration">
          {items.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={link}>
              <Icon className="size-[1.05rem] shrink-0" />
              <span className="truncate">{label}</span>
              {badge > 0 && (
                <span className="ml-auto grid min-w-5 place-items-center rounded-full grad-volt px-1.5 text-[0.7rem] font-bold text-[var(--tpl-primary-fg,#070a14)]">
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-[var(--line)] p-3 lg:block">
          <a href="/" className="mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-[0.84rem] font-medium text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text-1)]">
            <ArrowLeft className="size-4" /> Ma collection
          </a>
          <div className="flex items-center gap-2 px-1">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--surface-3)] text-[0.8rem] font-semibold">
              {(user.displayName ?? user.username).slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[0.82rem] font-semibold">{user.displayName}</div>
              <div className="truncate text-[0.68rem] text-faint">{user.roleLabel}</div>
            </div>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Changer de thème">
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={logout} aria-label="Se déconnecter" title="Se déconnecter">
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </aside>

      <main className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-4 flex items-center justify-between gap-2 lg:hidden">
          <a href="/" className="inline-flex items-center gap-1.5 text-[0.82rem] font-medium text-[var(--text-2)]">
            <ArrowLeft className="size-4" /> Ma collection
          </a>
          <span className="text-[0.78rem] text-faint">{user.displayName} · {user.roleLabel}</span>
        </div>
        {children}
      </main>
    </div>
  );
}
