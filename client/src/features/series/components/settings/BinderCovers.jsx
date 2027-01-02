import { useState } from 'react';
import { Palette } from 'lucide-react';
import { cx } from '../../../../shared/ui/cx.js';
import { CoverEditor } from '../../../binders/components/CoverEditor.jsx';
import { levelsOf, levelStats } from '../../domain/levels.js';

/** La couverture de chaque classeur de la série, avec son aperçu tel qu'il sera enregistré. */
export function BinderCovers({ draft, series, covers, runs, onChange }) {
  const [selected, setSelected] = useState(1);
  const levels = levelsOf(runs);
  const level = Math.min(selected, levels.length);
  const stats = levelStats(series, level);

  return (
    <section>
      <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
        <Palette className="size-3.5" /> {runs > 1 ? 'Couverture de chaque classeur' : 'Couverture du classeur'}
      </h4>
      {runs > 1 && (
        <div role="tablist" aria-label="Classeur à habiller" className="mb-3 flex gap-1 overflow-x-auto hide-scrollbar">
          {levels.map((n) => (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={level === n}
              onClick={() => setSelected(n)}
              className={cx(
                'tabular inline-flex min-h-9 pointer-coarse:min-h-10 shrink-0 items-center rounded-lg px-3 text-[0.78rem] font-medium transition-colors',
                level === n ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-2)] hover:bg-[var(--surface-2)]',
              )}
            >
              Classeur {n}
            </button>
          ))}
        </div>
      )}
      <CoverEditor
        key={level}
        series={draft}
        level={level}
        value={covers[String(level)] ?? {}}
        onChange={(cover) => onChange(level, cover)}
        stats={{
          owned: stats.owned,
          total: draft.totalCards ?? 0,
          runs,
          ...(runs > 1 ? { level: level } : {}),
          valueEur: stats.valueEur,
        }}
      />
      <p className="mt-2 text-[0.74rem] text-faint">
        {runs > 1
          ? 'Chaque fois que vous faites la série a son classeur : dans « Mes séries » dépliée, et dans la vue classeur de ce niveau.'
          : 'La couverture de ce classeur dans « Mes séries » et dans la vue classeur.'}
      </p>
    </section>
  );
}
