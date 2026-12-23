import { Gem } from 'lucide-react';
import { BarRows } from '../../../shared/charts/BarRows.jsx';
import { Title } from './Figure.jsx';

export function RaritySpread({ rarities }) {
  return (
    <div className="card p-4">
      <Title icon={Gem}>Par rareté</Title>
      <BarRows
        className="mt-3"
        rows={rarities.map((r) => ({
          key: r.rarity,
          label: r.rarity,
          value: r.cards,
          sub: r.copies > r.cards ? `· ${r.copies} ex.` : '',
        }))}
      />
    </div>
  );
}
