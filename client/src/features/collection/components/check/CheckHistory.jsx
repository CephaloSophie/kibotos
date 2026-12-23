import { Copy, History } from 'lucide-react';
import { CardVisual } from '../../../cards/components/CardVisual.jsx';

/** Les cartes vérifiées juste avant ; un clic y revient. */
export function CheckHistory({ cards, onPick }) {
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-1.5 text-[0.76rem] font-semibold uppercase tracking-wide text-faint">
        <History className="size-3.5" /> Vérifiées à l'instant
      </h4>
      <ul className="flex flex-wrap gap-1.5">
        {cards.map((c) => (
          <li key={c._id}>
            <button
              type="button"
              onClick={() => onPick(c)}
              className="flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] py-1 pl-1 pr-2.5 transition-colors hover:border-[var(--line-strong)]"
            >
              <span className="w-7 overflow-hidden rounded-md border border-[var(--line)]">
                <CardVisual card={c} owned={(c.quantity ?? 0) > 0} />
              </span>
              <span className="min-w-0 text-left">
                <span className="tabular block text-[0.68rem] font-semibold text-accent">{c.number}</span>
                <span className="block max-w-28 truncate text-[0.74rem]">{c.name}</span>
              </span>
              {(c.quantity ?? 0) > 0
                ? <span className="tabular text-[0.72rem] font-bold text-mint">×{c.quantity}</span>
                : <Copy className="size-3 text-[var(--text-3)]" />}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
