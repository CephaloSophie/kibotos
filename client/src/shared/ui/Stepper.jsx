import { Minus, Plus } from 'lucide-react';
import { Button } from './Button.jsx';

/** Un petit nombre qu'on règle d'un cran à la fois. */
export function Stepper({ label, value, onChange, min = 0, max = 99, text }) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
      <Button variant="ghost" size="icon" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`${label} : moins`}>
        <Minus className="size-4" />
      </Button>
      <span className="tabular min-w-10 text-center text-[0.86rem] font-semibold" aria-live="polite">{text ?? value}</span>
      <Button variant="ghost" size="icon" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`${label} : plus`}>
        <Plus className="size-4" />
      </Button>
    </div>
  );
}
