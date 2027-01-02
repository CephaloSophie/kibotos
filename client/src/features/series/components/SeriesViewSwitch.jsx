import { BookOpen, LayoutDashboard, LayoutGrid } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';

const VIEWS = [
  { key: 'grille', label: 'Grille', icon: LayoutGrid },
  { key: 'classeur', label: 'Classeur', icon: BookOpen },
  { key: 'tableau', label: 'Tableau de bord', short: 'Bilan', icon: LayoutDashboard },
];

/** Grille, classeur ou tableau de bord. */
export function SeriesViewSwitch({ view, onView }) {
  return (
    <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5 w-fit">
      {VIEWS.map(({ key, label, short, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onView(key)}
          className={cx(
            'inline-flex h-9 pointer-coarse:h-10 items-center gap-1.5 rounded-lg px-3.5 text-[0.82rem] max-sm:gap-1 max-sm:px-2 font-medium transition-colors',
            view === key
              ? 'bg-[var(--surface-3)] text-[var(--text-1)]'
              : 'text-[var(--text-3)] hover:text-[var(--text-1)]',
          )}
        >
          <Icon className="size-4" />
          <span className={short ? 'hidden sm:inline' : ''}>{label}</span>
          {short ? <span className="sm:hidden">{short}</span> : null}
        </button>
      ))}
    </div>
  );
}
