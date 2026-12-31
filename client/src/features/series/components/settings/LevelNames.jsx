import { Layers, Pencil } from 'lucide-react';
import { count } from '../../../../shared/format/numbers.js';
import { Input } from '../../../../shared/ui/Input.jsx';
import { levelName, levelsOf, levelStats } from '../../domain/levels.js';

/** Le nom de chaque fois, affiché sur sa pastille et sur son classeur. */
export function LevelNames({ series, runs, labels, onChange }) {
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
        <Layers className="size-3.5" /> Nom de chaque fois
      </h4>
      <div className="space-y-2">
        {levelsOf(runs).map((n) => {
          const s = levelStats(series, n);
          return (
            <div key={n} className="flex items-center gap-2">
              <span className="tabular w-24 shrink-0 text-[0.78rem] text-muted">
                {levelName(n)}
                <span className="block text-[0.68rem] text-faint">
                  {count(s.owned)} cartes
                </span>
              </span>
              <Input
                value={labels[n] ?? ''}
                onChange={(e) => onChange({ ...labels, [n]: e.target.value })}
                placeholder={n === 1 ? 'ex. Ma collection' : `ex. Classeur ${n}`}
                maxLength={80}
              />
            </div>
          );
        })}
      </div>
      <p className="mt-2 flex items-start gap-1.5 text-[0.74rem] text-faint">
        <Pencil className="mt-0.5 size-3" />
        Un nom par classeur. Celui de la 1ʳᵉ fois remplace le surnom quand il est rempli.
      </p>
    </section>
  );
}
