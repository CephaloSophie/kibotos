import { Crown } from 'lucide-react';
import { dateShort } from '../../../shared/format/dates.js';
import { money } from '../../../shared/format/numbers.js';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { Title } from './Figure.jsx';
import { Highlight } from './Highlight.jsx';

/** Les pièces maîtresses du périmètre, et la plus chère qui lui manque. */
export function Masterpieces({ highlights, onOpenCard }) {
  return (
    <div className="card p-4 lg:col-span-3">
      <Title icon={Crown}>Pièces maîtresses</Title>
      <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Highlight
          label="La plus chère" card={highlights.valuable?.[0]} onOpen={onOpenCard}
          note={(c) => money(c.priceEur)}
        />
        <Highlight
          label="La plus répétée" card={highlights.duplicated?.[0]} onOpen={onOpenCard}
          note={(c) => `${c.quantity} exemplaires · ${c.quantity - 1} en trop`}
        />
        <Highlight
          label="La plus rare" card={highlights.rarest?.card} onOpen={onOpenCard}
          note={() => (highlights.rarest
            ? `${highlights.rarest.rarity} — ${highlights.rarest.catalogCount} au catalogue`
            : null)}
        />
        <Highlight
          label="La dernière arrivée" card={highlights.latest?.[0]} onOpen={onOpenCard}
          note={(c) => dateShort(c.lastAcquiredAt)}
        />
      </div>

      {highlights.missingTop ? (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3">
          <div className="w-12 shrink-0 opacity-70">
            <CardVisual card={highlights.missingTop} />
          </div>
          <div className="min-w-0 text-[0.82rem]">
            <div className="text-faint">La plus chère qui vous manque</div>
            <div className="truncate font-semibold">{highlights.missingTop.name}</div>
            <div className="text-accent">{highlights.missingTop.number} · {money(highlights.missingTop.priceEur)}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
