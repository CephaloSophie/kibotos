import { CalendarDays, CircleCheck, CircleSlash, Eye, Plus, Tag as TagIcon } from 'lucide-react';
import { dateShort } from '../../../../shared/format/dates.js';
import { money, plural } from '../../../../shared/format/numbers.js';
import { Badge } from '../../../../shared/ui/Badge.jsx';
import { Button } from '../../../../shared/ui/Button.jsx';
import { cx } from '../../../../shared/ui/cx.js';
import { CardVisual } from '../../../cards/components/CardVisual.jsx';
import { CopiesBadge } from '../../../cards/components/CopiesBadge.jsx';

/** Le verdict : possédée ou non, en combien d'exemplaires, et les détails de la carte. */
export function CheckedCard({ card, onAdd, onOpenDetail }) {
  const owned = (card.quantity ?? 0) > 0;

  return (
    <div
      className={cx(
        'overflow-hidden rounded-2xl border anim-rise',
        owned ? 'border-mint-500/40 bg-mint-500/[0.06]' : 'border-[var(--line-strong)] bg-[var(--surface-2)]/50',
      )}
    >
      <div className={cx(
        'flex items-center gap-2.5 border-b px-4 py-3',
        owned ? 'border-mint-500/25' : 'border-[var(--line)]',
      )}>
        {owned
          ? <CircleCheck className="size-6 shrink-0 text-mint" />
          : <CircleSlash className="size-6 shrink-0 text-[var(--text-3)]" />}
        <div className="min-w-0 flex-1">
          <p className={cx('font-display text-[1.05rem] font-semibold', owned ? 'text-mint' : 'text-[var(--text-2)]')}>
            {owned ? 'Carte possédée' : 'Carte non possédée'}
          </p>
          <p className="text-[0.78rem] text-muted">
            {owned
              ? `${card.quantity} exemplaire${plural(card.quantity)} en collection${card.quantity > 1 ? ' — doublon' : ''}`
              : 'Elle manque encore à votre collection.'}
          </p>
        </div>
        {owned && <CopiesBadge quantity={card.quantity} />}
      </div>

      <div className="flex flex-col gap-4 p-4 sm:flex-row">
        <div className="w-28 shrink-0 overflow-hidden rounded-xl border border-[var(--line)] sm:w-32">
          <CardVisual card={card} owned={owned} eager />
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular text-[0.8rem] font-semibold text-accent">{card.number}</span>
              <h3 className="truncate font-display text-[1.1rem] font-semibold">{card.name}</h3>
            </div>
            <p className="mt-0.5 text-[0.78rem] text-muted">
              {card.seriesName} · {card.rarity ?? 'rareté inconnue'}
              {card.illustrator && ` · ${card.illustrator}`}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-2 text-[0.8rem] sm:grid-cols-3">
            <Cell label="Valeur unitaire" value={money(card.priceEur)} />
            {owned && (
              <Cell
                label="Total possédé"
                value={money((card.priceEur ?? 0) * card.quantity)}
                tone="accent"
              />
            )}
            {owned && (
              <Cell
                label="Dernière obtention"
                value={dateShort(card.lastAcquiredAt)}
                icon={CalendarDays}
              />
            )}
          </dl>

          {(card.tags ?? []).length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {card.tags.map((t) => (
                <Badge key={t} tone="neutral"><TagIcon className="size-2.5" />{t}</Badge>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-0.5">
            <Button
              size="sm"
              variant={owned ? 'secondary' : 'primary'}
              onClick={onAdd}
            >
              <Plus className="size-4" />
              {owned ? 'Un exemplaire de plus' : 'Ajouter à ma collection'}
            </Button>

            <Button size="sm" variant="ghost" onClick={onOpenDetail}>
              <Eye className="size-4" /> Fiche complète
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Cell({ label, value, tone, icon: Icon }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] px-3 py-2">
      <dt className="flex items-center gap-1 text-[0.66rem] uppercase tracking-wide text-faint">
        {Icon && <Icon className="size-3" />}{label}
      </dt>
      <dd className={cx('tabular mt-0.5 font-semibold', tone === 'accent' && 'text-accent')}>{value}</dd>
    </div>
  );
}
