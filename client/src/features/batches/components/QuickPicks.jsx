import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { seriesApi } from '../../series/seriesApi.js';

/** Trois cartes manquantes de la série, pour compléter sans taper. */
export function QuickPicks({ seriesId, onPick, disabled }) {
  const [cards, setCards] = useState([]);

  useEffect(() => {
    let alive = true;
    if (!seriesId) { setCards([]); return undefined; }
    seriesApi.cards(seriesId, { filter: 'missing', limit: 6, sort: 'index' })
      .then((r) => { if (alive) setCards(r.data ?? []); })
      .catch(() => { if (alive) setCards([]); });
    return () => { alive = false; };
  }, [seriesId]);

  if (!cards.length || disabled) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-[0.76rem] font-medium uppercase tracking-wide text-faint">
        Premières manquantes de la série
      </h4>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        {cards.map((c) => (
          <button
            key={c._id}
            type="button"
            onClick={() => onPick(c)}
            className="group flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] py-1 pl-1 pr-2.5 text-left transition-all hover:border-volt-400/45"
          >
            <span className="w-7 overflow-hidden rounded-md border border-[var(--line)]">
              <CardVisual card={c} owned={false} />
            </span>
            <span className="min-w-0">
              <span className="tabular block text-[0.75rem] font-semibold text-accent">{c.number}</span>
              <span className="block max-w-24 truncate text-[0.74rem]">{c.name}</span>
            </span>
            <Plus className="size-3.5 shrink-0 text-[var(--text-3)] transition-colors group-hover:text-accent" />
          </button>
        ))}
      </div>
    </div>
  );
}
