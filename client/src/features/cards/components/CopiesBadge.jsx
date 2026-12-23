import { Copy } from 'lucide-react';
import { plural } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';

/** Compteur d'exemplaires, lisible d'un coup d'œil dans la grille. */
export function CopiesBadge({ quantity, className, tone, title }) {
  if (!quantity) return null;
  const duplicated = tone === undefined ? quantity > 1 : tone === 'volt';

  return (
    <span
      title={title ?? `${quantity} exemplaire${plural(quantity)}`}
      className={cx(
        'tabular inline-flex items-center gap-1 rounded-full border px-2 font-bold shadow-sm backdrop-blur-sm',
        duplicated
          ? 'h-7 border-volt-300/70 bg-volt-400 text-[0.84rem] text-ink-950'
          : 'h-6 border-mint-400/70 bg-mint-500 text-[0.74rem] text-white',
        className,
      )}
    >
      {duplicated && <Copy className="size-3" strokeWidth={2.6} />}
      ×{quantity}
    </span>
  );
}
