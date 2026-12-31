import { Pencil, Trash2 } from 'lucide-react';
import { count, money, plural } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { cx } from '../../../shared/ui/cx.js';

/** Une liste de favoris : sa couleur, ce qu'elle contient, ce qu'elle vaut. */
export function FavoriteCard({ favorite, selected, onSelect, onEdit, onRemove }) {
  return (
    <article
      className={cx(
        'surface group relative overflow-hidden rounded-2xl p-4 transition-all duration-300',
        selected ? 'ring-2' : 'hover:-translate-y-0.5 hover:shadow-lift',
      )}
      style={selected ? { '--tw-ring-color': favorite.color } : undefined}
    >
      <span
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: favorite.color }}
        aria-hidden
      />

      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onSelect}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex items-center gap-2">
            <span
              className="grid size-8 shrink-0 place-items-center rounded-xl text-base shadow-sm"
              style={{ background: favorite.color }}
            >
              {favorite.emoji}
            </span>
            <h2 className="truncate font-display text-[1.02rem] font-semibold">{favorite.name}</h2>
          </div>
          <p className="tabular mt-2 text-[0.78rem] text-muted">
            {count(favorite.cards)} carte{plural(favorite.cards)} · {count(favorite.copies)} ex. ·{' '}
            <span className="font-semibold text-[var(--text-1)]">{money(favorite.valueEur)}</span>
          </p>
        </button>

        <div className="flex shrink-0 gap-0.5">
          <Button variant="ghost" size="iconSm" onClick={onEdit} title="Renommer">
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="ghost" size="iconSm" className="hover:text-rose" title="Supprimer la liste"
            onClick={onRemove}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
    </article>
  );
}
