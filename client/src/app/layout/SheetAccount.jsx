import { LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/account/AuthProvider.jsx';
import { cx } from '../../shared/ui/cx.js';
import { Avatar } from './Avatar.jsx';
import { DiamondsLink } from './DiamondsLink.jsx';

/** Feuille « Plus » : le compte, la boutique, la déconnexion. */
export function SheetAccount({ onClose }) {
  const { user, logout } = useAuth();
  const tile = 'flex min-h-[3.25rem] items-center gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3 py-2.5 text-[0.86rem] font-semibold active:bg-[var(--surface-3)]';
  return (
    <section>
      <p className="px-1 pb-1.5 text-[0.75rem] font-semibold uppercase tracking-wider text-faint">Compte</p>
      <div className="grid grid-cols-2 gap-2">
        <NavLink to="/compte" onClick={onClose} className={tile}>
          <Avatar user={user} small />
          <span className="min-w-0 truncate">{user?.displayName}</span>
        </NavLink>
        <button type="button" onClick={logout} className={cx(tile, 'text-left')}>
          <LogOut className="size-[1.05rem]" /> Se déconnecter
        </button>
        <DiamondsLink className={tile} onClick={onClose} label="Boutique" />
      </div>
    </section>
  );
}
