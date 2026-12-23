import { money, plural } from '../../../../shared/format/numbers.js';
import { cx } from '../../../../shared/ui/cx.js';
import { CopiesBadge } from '../../../cards/components/CopiesBadge.jsx';
import { OwnedBadge } from '../../../cards/components/OwnedBadge.jsx';

/** Possédée ou non, en combien d'exemplaires, pour quelle valeur. */
export function OwnershipBanner({ card, owned }) {
  const quantity = card.quantity ?? 0;
  return (
    <div className={cx(
      'flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5',
      owned
        ? 'border-mint-500/40 bg-mint-500/[0.07]'
        : 'border-[var(--line-strong)] bg-[var(--surface-2)]/60',
    )}>
      <OwnedBadge quantity={quantity} />
      <div className="min-w-0 flex-1">
        <p className={cx('text-[0.92rem] font-semibold', owned ? 'text-mint' : 'text-[var(--text-2)]')}>
          {owned ? 'Carte possédée' : 'Carte non possédée'}
        </p>
        <p className="text-[0.76rem] text-muted">
          {owned
            ? `${quantity} exemplaire${plural(quantity)}${quantity > 1 ? ' — doublon' : ''} · ${money((card.priceEur ?? 0) * quantity)} au total`
            : 'Elle manque encore à votre collection.'}
        </p>
      </div>
      {owned && <CopiesBadge quantity={quantity} />}
    </div>
  );
}
