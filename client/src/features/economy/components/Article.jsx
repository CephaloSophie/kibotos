import { Gem } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { cx } from '../../../shared/ui/cx.js';

export function Article({ title, lines, price, balance, busy, soldOut, highlight, onBuy }) {
  const short = price - balance;
  return (
    <article className={cx('surface flex flex-col rounded-2xl p-4', highlight && 'border-[var(--tpl-selected-border)]')}>
      <h3 className="font-semibold">{title}</h3>
      {lines.filter(Boolean).map((line) => <p key={line} className="mt-0.5 text-[0.82rem] text-muted">{line}</p>)}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        <span className="tabular flex items-center gap-1.5 font-semibold"><Gem className="size-4 text-accent" /> {count(price)}</span>
        {soldOut ? <span className="text-[0.8rem] text-muted">Déjà obtenu</span>
          : short > 0 ? <span className="text-[0.8rem] text-muted">Il en manque {count(short)}</span>
            : <Button onClick={onBuy} disabled={busy}>Obtenir</Button>}
      </div>
    </article>
  );
}
