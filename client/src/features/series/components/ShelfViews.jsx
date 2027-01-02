import { LayoutGrid, LibraryBig, List } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';

export const SHELF_VIEWS = [
  { key: 'shelf', label: 'Classeurs', icon: LibraryBig },
  { key: 'wall', label: 'Ensemble', icon: LayoutGrid },
  { key: 'list', label: 'Liste', icon: List },
];

/** Comment « Mes séries » se montre : de grandes couvertures, tous les classeurs en petit, ou une ligne par série. */
export function ShelfViews({ view, onChange }) {
  return (
    <div role="group" aria-label="Présentation" className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
      {SHELF_VIEWS.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          aria-pressed={view === key}
          onClick={() => onChange(key)}
          className={cx(
            'inline-flex min-h-9 pointer-coarse:min-h-10 items-center gap-1.5 rounded-[0.6rem] px-3 text-[0.8rem] font-medium transition-colors',
            view === key ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-2)] hover:text-[var(--text-1)]',
          )}
        >
          <Icon className="size-4" /> {label}
        </button>
      ))}
    </div>
  );
}
