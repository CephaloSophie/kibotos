import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, moneyShort } from '../../../shared/format/numbers.js';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { Title } from './Figure.jsx';

export function FavoriteLists({ favorites }) {
  return (
    <section className="card p-4">
      <Title icon={Star}>Listes de favoris</Title>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {favorites.map((f) => (
          <Link
            key={f._id}
            to={`/favoris?favorite=${f._id}`}
            className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3 transition-colors hover:border-[var(--line-strong)]"
          >
            <div className="w-11 shrink-0">
              {f.top ? <CardVisual card={f.top} trueColor /> : (
                <div className="grid aspect-[63/88] place-items-center rounded-lg border border-dashed border-[var(--line)]">
                  <Star className="size-4 text-faint" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-[0.86rem] font-semibold">
                {f.emoji ? `${f.emoji} ` : ''}{f.name}
              </div>
              <div className="tabular text-[0.76rem] text-faint">
                {count(f.cards)} cartes · {count(f.copies)} ex. · {moneyShort(f.valueEur)}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
