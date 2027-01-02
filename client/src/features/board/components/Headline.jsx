import { SplitBar } from '../../../shared/charts/SplitBar.jsx';
import { count, moneyShort } from '../../../shared/format/numbers.js';
import { ProgressRing } from '../../../shared/ui/ProgressRing.jsx';
import { cx } from '../../../shared/ui/cx.js';

export function Headline({ data, hasCatalog }) {
  const { counts, value, scope } = data;
  return (
    <section className="card flex flex-wrap items-center gap-5 p-5">
      {hasCatalog ? (
        <ProgressRing value={counts.completion ?? 0} size={96} stroke={9}>
          <div className="text-center">
            <div className="tabular text-lg font-bold leading-none">{counts.completion ?? 0}%</div>
            <div className="text-[0.72rem] uppercase tracking-wide text-faint">complétée</div>
          </div>
        </ProgressRing>
      ) : null}

      <div className="min-w-[14rem] flex-1">
        <div className="text-[0.72rem] uppercase tracking-wide text-faint">
          {scope.subtitle ?? 'Toutes séries confondues'}
        </div>
        <h2 className="font-display text-xl font-semibold leading-tight sm:text-2xl">{scope.name}</h2>
        {hasCatalog ? (
          <SplitBar className="mt-3 max-w-md" owned={counts.owned} missing={counts.missing} />
        ) : (
          <p className="mt-2 text-[0.84rem] text-muted">
            {count(counts.owned)} cartes différentes · {count(counts.copies)} exemplaires
          </p>
        )}
      </div>

      <dl className="grid shrink-0 grid-cols-2 gap-x-6 gap-y-2 text-[0.82rem] sm:grid-cols-2">
        <Pair label="En un exemplaire" value={count(counts.singles)} />
        <Pair label="Exemplaires en trop" value={count(counts.extraCopies)} />
        {hasCatalog ? <Pair label="Manquantes" value={count(counts.missing)} tone="rose" /> : null}
        <Pair label="Valeur des doubles" value={moneyShort(value.extraEur)} />
      </dl>
    </section>
  );
}

const Pair = ({ label, value, tone }) => (
  <div>
    <dt className="text-[0.72rem] text-faint">{label}</dt>
    <dd className={cx('tabular font-semibold', tone === 'rose' && 'text-rose')}>{value}</dd>
  </div>
);
