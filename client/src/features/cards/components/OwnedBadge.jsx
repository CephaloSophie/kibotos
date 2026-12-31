import { Check, X } from 'lucide-react';
import { plural } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';

/**
 * Pastille d'état : possédée, en double, ou absente de la collection.
 *
 * `quantity` est le nombre d'exemplaires qui comptent dans le contexte affiché
 * — la quantité totale dans une série, ou ce qui reste disponible à partir du
 * niveau regardé.
 */
export function OwnedBadge({ quantity = 0, size = 'md', className, title }) {
  const owned = quantity > 0;
  const duplicated = quantity > 1;
  const dims = size === 'sm' ? 'size-5' : 'size-6';
  const icon = size === 'sm' ? 'size-3' : 'size-3.5';

  return (
    <span
      title={title ?? (owned
        ? `${quantity} exemplaire${plural(quantity)} en collection`
        : 'Carte non possédée')}
      className={cx(
        'grid shrink-0 place-items-center rounded-full border font-bold shadow-sm backdrop-blur-sm',
        dims,
        duplicated
          ? 'border-volt-300/70 bg-volt-400 text-ink-950'
          : owned
            ? 'border-mint-400/70 bg-mint-500 text-white'
            : 'border-[var(--line-strong)] bg-[var(--surface-1)]/85 text-[var(--text-3)]',
        className,
      )}
    >
      {owned ? <Check className={icon} strokeWidth={3.2} /> : <X className={icon} strokeWidth={3} />}
    </span>
  );
}
