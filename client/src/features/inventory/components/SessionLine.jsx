import { Check, Minus, Plus } from 'lucide-react';
import { money, plural } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Button } from '../../../shared/ui/Button.jsx';

/** Une ligne du pointage : attendu, compté, et l'écart entre les deux. */
export function SessionLine({ line, onCount }) {
  const { counted } = line;
  const gap = counted === null || counted === undefined ? null : counted - line.expected;

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-slate-100">
          <span className="text-slate-500">{line.number}</span> {line.name}
        </div>
        <div className="text-xs text-slate-500">
          attendu {line.expected} · {money(line.priceEur)}
        </div>
      </div>

      {gap === null ? null : gap === 0 ? (
        <Badge tone="success">conforme</Badge>
      ) : (
        <Badge tone={gap < 0 ? 'danger' : 'amber'}>
          {gap < 0 ? `${-gap} manquant${plural(-gap)}` : `${gap} en trop`}
        </Badge>
      )}

      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" aria-label="Un de moins"
          onClick={() => onCount(Math.max(0, (counted ?? line.expected) - 1))}>
          <Minus className="size-3.5" />
        </Button>
        <input
          type="number" min="0" max="999" inputMode="numeric"
          value={counted ?? ''}
          placeholder="—"
          onChange={(e) => onCount(e.target.value)}
          className="w-16 rounded-lg border border-[var(--line)] bg-slate-900/60 px-2 py-1.5 text-center text-sm"
        />
        <Button variant="ghost" size="sm" aria-label="Un de plus"
          onClick={() => onCount((counted ?? line.expected) + 1)}>
          <Plus className="size-3.5" />
        </Button>
        <Button variant="ghost" size="sm" aria-label="Conforme"
          onClick={() => onCount(line.expected)}>
          <Check className="size-3.5" />
        </Button>
      </div>
    </li>
  );
}
