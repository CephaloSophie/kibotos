import { useEffect, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cx } from '../../../shared/ui/cx.js';
import { useAuth } from '../../account/AuthProvider.jsx';
import { useActiveCategory } from '../categoryQueries.js';
import { CategoryMark } from './CategoryMark.jsx';

/**
 * Passer d'une collection à l'autre : la catégorie choisie s'applique à toute
 * l'application (séries, cartes, tableaux de bord). « Toutes » les réunit.
 */
export function CategorySwitcher({ variant = 'full' }) {
  const { switchCategory } = useAuth();
  const { id, category, followed } = useActiveCategory();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const choose = async (next) => {
    setOpen(false);
    if (String(next ?? '') === String(id ?? '')) return;
    setBusy(true);
    try { await switchCategory(next); } finally { setBusy(false); }
  };

  const label = category?.name ?? 'Toutes mes collections';
  const options = [...followed.map((c) => ({ id: String(c._id), category: c })), ...(followed.length > 1 ? [{ id: null, category: null }] : [])];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Changer de collection"
        className={cx(
          'flex w-full items-center gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] text-left transition-colors hover:border-[var(--line-strong)]',
          variant === 'icon' ? 'justify-center p-1.5' : 'px-2.5 py-2',
          busy && 'opacity-60',
        )}
      >
        <CategoryMark category={category} size={variant === 'full' ? 'md' : 'sm'} />
        {variant !== 'icon' && (
          <>
            <span className="min-w-0 flex-1">
              {variant === 'full' && <span className="block text-[0.66rem] uppercase tracking-wider text-faint">Collection</span>}
              <span className="block truncate text-[0.88rem] font-semibold">{label}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-[var(--text-3)]" />
          </>
        )}
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Collections"
          className={cx(
            'absolute z-50 mt-1.5 min-w-[15rem] overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--surface-1)] p-1.5 shadow-2xl anim-pop',
            variant === 'icon' ? 'left-0' : 'left-0 right-0',
          )}
        >
          {options.map((o) => {
            const active = String(o.id ?? '') === String(id ?? '');
            return (
              <button
                key={o.id ?? 'all'}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => choose(o.id)}
                className={cx(
                  'flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left text-[0.86rem]',
                  active ? 'bg-[var(--tpl-selected-bg)] text-[var(--tpl-selected-fg)]' : 'hover:bg-[var(--surface-2)]',
                )}
              >
                <CategoryMark category={o.category} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{o.category?.name ?? 'Toutes mes collections'}</span>
                  {o.category?.publisher && <span className="block truncate text-[0.72rem] text-muted">{o.category.publisher}</span>}
                </span>
                {active && <Check className="size-4" />}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => { setOpen(false); navigate('/compte'); }}
            className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-[var(--line)] px-2 py-2 text-left text-[0.82rem] text-[var(--text-2)] hover:bg-[var(--surface-2)]"
          >
            <span className="grid size-7 place-items-center"><Plus className="size-4" /></span>
            Ajouter une collection
          </button>
        </div>
      )}
    </div>
  );
}
