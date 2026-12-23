import { Copy } from 'lucide-react';
import { BarRows } from '../../../shared/charts/BarRows.jsx';
import { Title } from './Figure.jsx';

/** Combien de cartes sont détenues une fois, deux fois, trois fois… */
export function QuantitySpread({ quantities }) {
  return (
    <div className="card space-y-4 p-4 lg:col-span-2">
      <div>
        <Title icon={Copy}>Combien d'exemplaires</Title>
        <p className="mt-1 text-[0.76rem] text-faint">
          Une carte détenue 3 fois, ce sont 2 exemplaires en trop.
        </p>
        <BarRows
          className="mt-2"
          shade="scale"
          rows={quantities.map((q) => ({
            key: q.quantity,
            label: q.quantity === 1 ? 'En un exemplaire' : `Détenues ${q.quantity} fois`,
            value: q.cards,
            sub: q.quantity > 1 ? `· ${q.copies - q.cards} en trop` : '',
          }))}
        />
      </div>
    </div>
  );
}
