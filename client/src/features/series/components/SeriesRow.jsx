import { BookOpen, Copy, Layers, LayoutGrid } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, moneyShort } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { ProgressBar } from '../../../shared/ui/ProgressBar.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { progressOf } from '../domain/goals.js';
import { levelName, levelsAvailable, nickname } from '../domain/levels.js';

export function SeriesRow({ series, expand }) {
  const runs = Math.max(1, series.runs ?? 1);
  const available = levelsAvailable(series);
  const st = series.stats ?? {};
  const first = progressOf(series, 1);
  const alias = series.alias ?? null;

  return (
    <article className="surface overflow-hidden rounded-2xl">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/series/${series._id}`} className="truncate font-display text-[1.08rem] font-semibold hover:text-accent">
              {series.name}
            </Link>
            <span className="tabular rounded-md bg-[var(--surface-3)] px-1.5 py-px text-[0.72rem] font-semibold text-[var(--text-2)]">
              {series.setNumber}
            </span>
            {/* Replié : le nombre de fois que la série est faite. */}
            <span
              title={`Vous faites cette série ${runs} fois`}
              className="tabular inline-flex items-center gap-1 rounded-md border border-volt-400/45 bg-volt-400/12 px-1.5 py-px text-[0.72rem] font-semibold text-accent"
            >
              <Layers className="size-3" /> ×{runs}
            </span>
            {available > runs && (
              <span
                title={`Vous avez de quoi la faire ${available} fois`}
                className="tabular rounded-md border border-dashed border-[var(--line-strong)] px-1.5 py-px text-[0.72rem] text-[var(--text-3)]"
              >
                {available} possibles
              </span>
            )}
          </div>

          {alias && <p className="mt-0.5 truncate text-[0.8rem] text-accent">« {alias} »</p>}

          <div className="tabular mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.76rem]">
            {first.goal && <span className="font-semibold text-accent">{first.goal.name}</span>}
            <span className="text-muted">{count(first.owned)} / {count(first.total)} cartes</span>
            <span className="text-muted">{count(st.ownedQty ?? 0)} exemplaires</span>
            <span className="text-rose">{count(first.missing)} manquantes</span>
            {(st.duplicatedCopies ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-accent">
                <Copy className="size-3" /> {count(st.duplicatedCopies)} en double
              </span>
            )}
            <span className="font-semibold text-aqua">{moneyShort(st.valueEur)}</span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <ProgressBar
              value={first.completion}
              tone={first.completion >= 100 ? 'mint' : 'volt'}
              className="flex-1"
            />
            <span className="tabular w-11 shrink-0 text-right text-[0.76rem] font-semibold">
              {Math.round(first.completion)}%
            </span>
          </div>
        </div>

        {/* Aperçu : la série avec ses cartes, pas seulement des chiffres. */}
        {(series.preview ?? []).length > 0 && (
          <Link
            to={`/series/${series._id}`}
            title="Voir toutes les cartes de la série"
            className="-mx-1 flex shrink-0 gap-1 overflow-x-auto px-1 hide-scrollbar sm:max-w-[16rem]"
          >
            {series.preview.map((c) => (
              <span key={c._id} className="w-10 shrink-0 overflow-hidden rounded-md border border-[var(--line)]">
                <CardVisual card={c} owned={(c.quantity ?? 0) > 0} />
              </span>
            ))}
          </Link>
        )}

        <div className="flex shrink-0 items-center gap-1.5">
          <Button as={Link} to={`/series/${series._id}`} variant="secondary" size="sm">
            <LayoutGrid className="size-3.5" /> Cartes
          </Button>
          <Button as={Link} to={`/series/${series._id}?vue=classeur`} variant="secondary" size="sm">
            <BookOpen className="size-3.5" /> Classeur
          </Button>
        </div>
      </div>

      {/* Déplié : une entrée par fois, avec son nom et sa progression. */}
      {expand && (
        <div className="divide-y divide-[var(--line)] border-t border-[var(--line)] bg-[var(--surface-2)]/40">
          {Array.from({ length: available }).map((_, i) => {
            const n = i + 1;
            const s = progressOf(series, n);
            const label = nickname(series, n);
            const beyond = n > runs;
            return (
              <div key={n} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                <span className={cx('w-28 shrink-0 text-[0.8rem] font-semibold', beyond && 'text-[var(--text-3)]')}>
                  {label ?? levelName(n)}
                  {beyond && <span className="block text-[0.75rem] font-normal text-faint">non déclarée</span>}
                </span>
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <ProgressBar value={s.completion} tone={s.completion >= 100 ? 'mint' : 'volt'} className="flex-1" />
                  <span className="tabular w-24 shrink-0 text-right text-[0.76rem] text-muted">
                    {count(s.owned)} / {count(s.total)}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    as={Link}
                    to={`/series/${series._id}${n > 1 ? `?level=${n}` : ''}`}
                    variant="ghost"
                    size="xs"
                  >
                    Cartes
                  </Button>
                  <Button
                    as={Link}
                    to={`/series/${series._id}?vue=classeur${n > 1 ? `&level=${n}` : ''}`}
                    variant="ghost"
                    size="xs"
                  >
                    <BookOpen className="size-3" /> Classeur
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
