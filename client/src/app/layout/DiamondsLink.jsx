import { Gem } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useEconomy } from '../../features/economy/economyQueries.js';
import { count } from '../../shared/format/numbers.js';

/** Diamants du compte, vers la boutique ; absent tant qu'elle n'est pas ouverte. */
export function DiamondsLink({ className, onClick, label }) {
  const { data } = useEconomy();
  if (!data?.enabled) return null;
  return (
    <NavLink to="/boutique" onClick={onClick} className={className} title="Boutique" aria-label={`Boutique, ${count(data.diamonds)} diamants`}>
      <Gem className="size-4 shrink-0 text-accent" />
      <span className="tabular">{label ? `${label} · ` : ''}{count(data.diamonds)}</span>
    </NavLink>
  );
}

export const DIAMONDS_PILL = 'tpl-hit flex h-9 items-center gap-1.5 rounded-xl px-2 text-[0.8rem] font-semibold hover:bg-[var(--surface-2)]';
