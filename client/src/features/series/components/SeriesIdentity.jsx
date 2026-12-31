import { Pencil } from 'lucide-react';
import { dateShort } from '../../../shared/format/dates.js';
import { count, plural } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { ProgressRing } from '../../../shared/ui/ProgressRing.jsx';
import { levelName } from '../domain/levels.js';

/** Qui est cette série, et où vous en êtes : nom officiel, surnom, progression. */
export function SeriesIdentity({ series, level, measures }) {
  const { completion, owned, total, allCopies, goal } = measures;
  const levelLabel = series.runLabels?.[level] ?? null;

  return (
    <div className="flex min-w-0 items-center gap-4">
      <ProgressRing value={completion} size={78} stroke={7}>
        <div className="text-center">
          <div className="tabular font-display text-[0.95rem] font-semibold leading-none">
            {Math.floor(completion)}%
          </div>
          <div className="text-[0.52rem] uppercase tracking-wide text-faint">
            {level > 1 ? levelName(level) : goal?.short ?? 'complétée'}
          </div>
        </div>
      </ProgressRing>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* Nom officiel de la série : toujours affiché, non modifiable. */}
          <h1 className="font-display text-xl font-semibold sm:text-2xl lg:text-[1.7rem]">{series.name}</h1>
          <Badge tone="volt">{series.setNumber}</Badge>
          <Badge tone="neutral">{series.language}</Badge>
          {series.custom && <Badge tone="aqua" title="Visible de vous seul">Série privée</Badge>}
          {series.category && !series.custom && (
            <Badge tone="neutral" title="Catégorie">{series.category.icon ? `${series.category.icon} ` : ''}{series.category.name}</Badge>
          )}
          {/* Quelle fois on regarde, et le nom que vous lui avez donné. */}
          {(level > 1 || levelLabel) && (
            <Badge tone="aqua">
              {levelName(level)}{levelLabel ? ` · ${levelLabel}` : ''}
            </Badge>
          )}
        </div>

        {/* Surnom libre de la série — le nom officiel reste au-dessus. */}
        {series.alias && (
          <p className="mt-1 flex items-center gap-1.5 text-[0.86rem] font-medium text-accent">
            <Pencil className="size-3.5" /> « {series.alias} »
          </p>
        )}

        <p className="tabular mt-1 text-[0.82rem] sm:text-[0.88rem]">
          <span className="font-semibold">{count(owned)}</span>
          <span className="text-muted"> / {count(total)} cartes · </span>
          <span className="font-semibold text-accent">{count(allCopies)}</span>
          <span className="text-muted"> exemplaire{plural(allCopies)} au total</span>
        </p>

        {series.pricesUpdatedAt && (
          <p className="mt-0.5 hidden text-[0.74rem] text-faint sm:block">
            Prix {series.priceSource ? `(${series.priceSource})` : ''} au {dateShort(series.pricesUpdatedAt)}
          </p>
        )}
      </div>
    </div>
  );
}
