import { Layers } from 'lucide-react';
import { BarRows } from '../../../shared/charts/BarRows.jsx';
import { Title } from './Figure.jsx';

export function LevelSpread({ levels, total }) {
  return (
    <section className="card p-4">
      <Title icon={Layers}>Chaque fois que vous faites la série</Title>
      <BarRows
        className="mt-3"
        shade="scale"
        rows={levels.map((l) => ({
          key: l.level,
          label: l.level === 1 ? '1ʳᵉ fois' : `${l.level}ᵉ fois`,
          value: l.owned,
          total: total,
          sub: `· ${l.completion}%`,
        }))}
      />
    </section>
  );
}
