import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/account/AuthProvider.jsx';
import { cx } from '../../shared/ui/cx.js';
import { Avatar } from './Avatar.jsx';

export function AccountLink() {
  const { user } = useAuth();
  return (
    <NavLink
      to="/compte"
      className={({ isActive }) => cx(
        'flex min-w-0 items-center gap-2 rounded-xl px-1.5 py-1 transition-colors',
        isActive ? 'bg-[var(--tpl-selected-bg)]' : 'hover:bg-[var(--surface-2)]',
      )}
      title="Mon compte"
    >
      <Avatar user={user} />
      <span className="min-w-0">
        <span className="block truncate text-[0.82rem] font-semibold leading-tight">{user?.displayName}</span>
        <span className="block truncate text-[0.68rem] text-faint">{user?.roleLabel}</span>
      </span>
    </NavLink>
  );
}
