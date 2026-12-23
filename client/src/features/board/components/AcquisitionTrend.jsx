import { TrendingUp } from 'lucide-react';
import { AreaTrend } from '../../../shared/charts/AreaTrend.jsx';
import { count } from '../../../shared/format/numbers.js';
import { formatMonth } from '../domain/formatMonth.js';
import { Title } from './Figure.jsx';

export function AcquisitionTrend({ timeline }) {
  return (
    <div className="card p-4">
      <Title icon={TrendingUp}>Acquisitions dans le temps</Title>
      {(timeline?.length ?? 0) > 1 ? (
        <AreaTrend
          className="mt-3"
          unit=" ex."
          points={timeline.map((m) => ({ label: formatMonth(m.month), value: m.copies }))}
        />
      ) : (
        <p className="mt-3 text-[0.84rem] text-muted">
          {timeline?.length === 1
            ? `${count(timeline[0].copies)} exemplaires, tous obtenus en ${formatMonth(timeline[0].month)}. La courbe apparaîtra dès qu'un deuxième mois sera renseigné.`
            : 'Aucune date d\'obtention enregistrée pour l\'instant.'}
        </p>
      )}
    </div>
  );
}
