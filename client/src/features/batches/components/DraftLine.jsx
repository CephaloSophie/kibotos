import { Minus, Plus, Trash2 } from 'lucide-react';
import { money } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';
import { CardVisual } from '../../cards/components/CardVisual.jsx';

export function DraftLine({ line, onQuantity, onPrinting, onRemove, highlight, latest }) {
  const alreadyOwned = line.card.quantity ?? 0;
  const versions = line.card.versions ?? [];
  return (
    <li
      className={cx(
        'anim-rise flex items-center gap-2.5 rounded-xl border p-2 transition-all duration-300',
        highlight
          ? 'border-volt-400/60 bg-volt-400/10 anim-ring'
          : 'border-[var(--line)] bg-[var(--surface-1)]',
      )}
    >
      <div className="w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--line)]">
        <CardVisual card={line.card} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="tabular text-[0.72rem] font-semibold text-accent">{line.card.number}</span>
          <span className="tabular text-[0.75rem] text-faint">{money(line.card.priceEur)}</span>
          {latest && (
            <span className="whitespace-nowrap rounded-full bg-[var(--accent-soft)] px-1.5 py-px text-[0.72rem] font-semibold uppercase tracking-wide text-accent">
              Dernière
            </span>
          )}
        </div>
        <div className="truncate text-[0.8rem] font-medium leading-tight">{line.card.name}</div>
        <div className="mt-0.5 text-[0.75rem]">
          {alreadyOwned > 0 ? (
            <span className="text-accent">Déjà en collection ×{alreadyOwned}</span>
          ) : (
            <span className="text-mint">Nouvelle carte</span>
          )}
        </div>
        {versions.length > 1 && (
          <select
            aria-label={`Tirage : ${line.card.name}`}
            value={line.version ?? versions[0]}
            onChange={(e) => onPrinting(e.target.value)}
            className={cx(
              'mt-1 h-9 max-w-full rounded-lg border bg-[var(--surface-2)] px-1.5 text-[0.74rem] sm:h-7',
              line.version ? 'border-volt-400/60 font-semibold text-accent' : 'border-[var(--line)] text-[var(--text-2)]',
            )}
          >
            {versions.map((version) => <option key={version} value={version}>{version}</option>)}
          </select>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-0.5">
        <button
          type="button"
          onClick={() => onQuantity(line.quantity - 1)}
          className="grid size-9 pointer-coarse:size-10 place-items-center rounded-md text-[var(--text-2)] hover:bg-[var(--surface-3)] hover:text-[var(--text-1)] sm:size-7"
          aria-label="Moins"
        >
          <Minus className="size-3" />
        </button>
        <span className="tabular w-6 text-center text-[0.8rem] font-semibold">{line.quantity}</span>
        <button
          type="button"
          onClick={() => onQuantity(line.quantity + 1)}
          className="grid size-9 pointer-coarse:size-10 place-items-center rounded-md text-accent hover:bg-volt-400/20 sm:size-7"
          aria-label="Plus"
        >
          <Plus className="size-3" />
        </button>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="grid size-10 shrink-0 place-items-center rounded-lg text-[var(--text-3)] transition-colors hover:bg-rose-500/15 hover:text-rose sm:size-7"
        aria-label={`Retirer ${line.card.name}`}
      >
        <Trash2 className="size-3.5" />
      </button>
    </li>
  );
}
