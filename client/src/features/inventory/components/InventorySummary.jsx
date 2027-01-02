import { BookOpen, Boxes, Layers, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, money } from '../../../shared/format/numbers.js';
import { ProgressBar } from '../../../shared/ui/ProgressBar.jsx';
import { SkeletonGrid } from '../../../shared/ui/SkeletonGrid.jsx';
import { Stat } from '../../../shared/ui/Stat.jsx';
import { useInventoryOverview } from '../inventoryQueries.js';

export function InventorySummary() {
  const { data, isLoading } = useInventoryOverview();
  if (isLoading || !data) return <SkeletonGrid n={8} />;

  const { cards, binder, extras, series, value, movements } = data;
  const fill = binder.capacity ? Math.round((binder.copies / binder.capacity) * 1000) / 10 : 0;

  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Exemplaires au total" value={count(cards.copies)} icon={Boxes}
          sub={`${count(cards.owned)} cartes différentes`} tone="volt" />
        <Stat label="Rangés en classeur" value={count(binder.copies)} icon={BookOpen}
          sub={`sur ${count(binder.capacity)} emplacements`} />
        <Stat label="Supplémentaires hors classeur" value={count(extras.copies)} icon={Layers}
          sub={`valeur ${money(extras.valueEur)}`} tone="amber" />
        <Stat label="Valeur de la collection" value={money(value.ownedEur)} icon={Sparkles}
          sub={`catalogue ${money(value.catalogEur)}`} />
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
            Remplissage des classeurs
          </h2>
          <span className="text-sm text-slate-400">
            {count(binder.copies)} / {count(binder.capacity)} · {fill}%
          </span>
        </div>
        <ProgressBar value={fill} />
        <p className="mt-3 text-xs text-slate-500">
          Un emplacement par carte du catalogue et par fois que vous faites la série.
          Il en reste {count(binder.missing)} à garnir.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="En un seul exemplaire" value={count(cards.singles)} />
        <Stat label="Cartes en double ou plus" value={count(cards.duplicatedCards)} />
        <Stat label="Exemplaires en double" value={count(cards.duplicatedCopies)} />
        <Stat label="Cartes manquantes" value={count(cards.missing)} tone="danger" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">Séries</h2>
          <dl className="space-y-2 text-sm">
            <Line label="Séries au catalogue" value={count(series.total)} />
            <Line label="Dont suivies" value={count(series.tracked)} />
            <Line label="Dont au moins une carte possédée" value={count(series.owned)} />
            <Line label="Dont aucune carte possédée" value={count(series.empty)} />
            <Line label="Dont complètes" value={count(series.complete)} />
            <Line label="Séries connues / personnelles"
              value={`${count(series.known)} / ${count(series.custom)}`} />
          </dl>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">
            Cartes sorties de la collection
          </h2>
          <dl className="space-y-2 text-sm">
            <Line label="Échangées" value={count(movements.trade)} />
            <Line label="Données" value={count(movements.gift)} />
            <Line label="Vendues" value={count(movements.sale)} />
            <Line label="Perdues" value={count(movements.loss)} />
          </dl>
          <Link to="/echanges" className="mt-3 inline-flex min-h-7 items-center pointer-coarse:min-h-10 text-sm text-amber-300 hover:underline">
            Voir le détail des mouvements →
          </Link>
        </div>
      </section>

      <p className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-4 text-xs text-slate-500">
        Deux égalités doivent tenir partout : <strong className="text-slate-300">exemplaires = uniques +
        exemplaires en double</strong> et <strong className="text-slate-300">exemplaires = rangés en
        classeur + supplémentaires</strong>. Si elles se rompent, l'onglet Anomalies le signale.
      </p>
    </div>
  );
}

const Line = ({ label, value }) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-[var(--line)] pb-1.5">
    <dt className="text-slate-400">{label}</dt>
    <dd className="font-semibold text-slate-100">{value}</dd>
  </div>
);
