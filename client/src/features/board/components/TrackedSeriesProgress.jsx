import { Layers } from 'lucide-react';
import { BarRows } from '../../../shared/charts/BarRows.jsx';
import { Title } from './Figure.jsx';

export function TrackedSeriesProgress({ series }) {
  return (
    <section className="card p-4">
      <Title icon={Layers}>Séries suivies</Title>
      <BarRows
        className="mt-3"
        unit=""
        rows={series.map((s) => ({
          key: s._id,
          label: s.name,
          value: s.owned,
          total: s.totalCards,
          sub: `· ${s.completion}%`,
        }))}
      />
    </section>
  );
}
