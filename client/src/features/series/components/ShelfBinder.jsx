import { LayoutGrid } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, moneyShort, plural } from '../../../shared/format/numbers.js';
import { BinderBook } from '../../binders/components/BinderBook.jsx';
import { progressOf } from '../domain/goals.js';
import { levelName } from '../domain/levels.js';
import { StarBinder } from './StarBinder.jsx';

const missingText = (missing, goal) => {
  if (missing <= 0) return 'Rien ne manque';
  return goal ? `Reste ${count(missing)}` : `${count(missing)} manquante${plural(missing)}`;
};

/**
 * Une série rangée sur l'étagère, à sa couverture. Sans `level` : la série
 * repliée, un seul classeur marqué ×N. Avec : le classeur de ce niveau seul.
 */
export function ShelfBinder({ series, level }) {
  const n = level ?? 1;
  const st = progressOf(series, n);
  const runs = Math.max(1, series.runs ?? 1);
  const missing = st.missing ?? 0;
  const at = n > 1 ? `&level=${n}` : '';

  return (
    <article className="group relative min-w-0">
      <StarBinder series={series} level={n} />
      <Link
        to={`/series/${series._id}?vue=classeur${at}`}
        className="block rounded-[0.9rem] transition-transform duration-200 ease-out hover:-translate-y-1 focus-visible:-translate-y-1"
        title={`Ouvrir le classeur « ${series.name} »${level ? ` — ${levelName(n)}` : ''}`}
      >
        <BinderBook
          series={series}
          level={n}
          stats={{
            owned: st.owned,
            total: st.total,
            runs,
            ...(level ? { level } : {}),
            valueEur: level ? st.valueEur : series.stats?.valueEur,
          }}
        />
      </Link>
      <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
        <span className="tabular min-w-0 truncate text-[0.74rem] text-muted" title={moneyShort(level ? st.valueEur : series.stats?.valueEur)}>
          {st.goal && <span className="block truncate font-semibold text-[var(--text-2)]">{st.goal.short}</span>}
          {missingText(missing, st.goal)}
        </span>
        <Link
          to={`/series/${series._id}${n > 1 ? `?level=${n}` : ''}`}
          className="inline-flex min-h-7 pointer-coarse:min-h-10 shrink-0 items-center gap-1 rounded-lg px-1.5 py-1 text-[0.74rem] font-medium text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text-1)]"
          title="Voir les cartes de la série"
        >
          <LayoutGrid className="size-3.5" /> Cartes
        </Link>
      </div>
    </article>
  );
}
