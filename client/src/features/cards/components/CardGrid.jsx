import { LayoutGrid, Rows3, SearchX } from 'lucide-react';
import { count, plural } from '../../../shared/format/numbers.js';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Pagination } from '../../../shared/ui/Pagination.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { SkeletonGrid } from '../../../shared/ui/SkeletonGrid.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { CardTile } from './CardTile.jsx';

export const PAGE_SIZES = [24, 48, 96, 150, 300];

/**
 * Grille paginée de cartes, partagée par la vue « série » et la vue globale.
 * La taille de page et la densité d'affichage sont réglables ici.
 */
export function CardGrid({
  cards, meta, favorites, loading, onPage, onLimit, onDensity, density = 'confort',
  onOpen, onIncrement, onDecrement, level = 1,
  emptyTitle = 'Aucune carte ne correspond', emptyHint, header,
}) {
  const dense = density === 'compact';

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      {header}

      {onDensity && (
        <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
          <button
            type="button"
            onClick={() => onDensity('confort')}
            title="Affichage confortable"
            className={cx(
              'grid size-8 pointer-coarse:size-10 place-items-center rounded-lg transition-colors',
              !dense ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-3)] hover:text-[var(--text-1)]',
            )}
          >
            <LayoutGrid className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDensity('compact')}
            title="Affichage compact"
            className={cx(
              'grid size-8 pointer-coarse:size-10 place-items-center rounded-lg transition-colors',
              dense ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-3)] hover:text-[var(--text-1)]',
            )}
          >
            <Rows3 className="size-3.5" />
          </button>
        </div>
      )}

      {onLimit && (
        <label className="flex items-center gap-1.5 text-[0.76rem] text-muted">
          <span className="hidden sm:inline">Par page</span>
          <Select
            value={String(meta?.limit ?? 48)}
            onChange={(e) => onLimit(Number(e.target.value))}
            aria-label="Nombre de cartes par page"
            className="h-9 w-auto min-w-[4.75rem] text-[0.8rem]"
          >
            {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
          </Select>
        </label>
      )}
    </div>
  );

  if (loading && !cards?.length) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">{toolbar}</div>
        <SkeletonGrid n={12} />
      </div>
    );
  }

  if (!cards?.length) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">{toolbar}</div>
        <EmptyState icon={SearchX} title={emptyTitle}>{emptyHint}</EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="tabular text-[0.8rem] text-muted">
          {count(meta?.total)} carte{plural(meta?.total ?? 0)}
          {meta?.pages > 1 && <span className="text-faint"> · page {meta.page} sur {meta.pages}</span>}
        </p>
        {toolbar}
      </div>

      <div
        className={cx(
          'grid gap-3',
          dense
            ? 'grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-10'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6',
          loading && 'opacity-60 transition-opacity',
        )}
      >
        {cards.map((card, i) => (
          <CardTile
            key={card._id}
            card={card}
            favorites={favorites}
            eager={i < 6}
            dense={dense}
            level={level}
            onOpen={onOpen}
            onIncrement={onIncrement}
            onDecrement={onDecrement}
          />
        ))}
      </div>

      <Pagination meta={meta} onPage={onPage} className="pt-2" />
    </div>
  );
}
