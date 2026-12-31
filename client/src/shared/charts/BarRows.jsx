import { cx } from '../ui/cx.js';
import { vizStep } from './vizStep.js';

/**
 * Barres horizontales : un libellé, une piste, une valeur écrite.
 *
 * `rows` : `{ key, label, value, sub, total }`. Quand `total` est fourni, la
 * piste représente le catalogue et la barre ce qui est possédé — on lit la
 * part remplie sans avoir à comparer deux graphiques.
 */
export function BarRows({ rows, max, unit = '', className, onSelect, selected, shade = 'uni' }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.total ?? r.value));

  /*
   * `shade = 'scale'` n'a de sens que si l'ordre des lignes est lui-même une
   * grandeur — « détenues 2 fois, 3 fois, 4 fois… ». Ailleurs, la longueur de
   * la barre dit déjà le combien : une seule teinte suffit, et la couleur ne
   * raconte pas une histoire qu'elle n'a pas.
   */

  return (
    <ul className={cx('space-y-1.5', className)}>
      {rows.map((row, i) => {
        const share = Math.max(0, Math.min(1, (row.value ?? 0) / top));
        const trackShare = row.total ? Math.max(0, Math.min(1, row.total / top)) : 1;
        const active = selected !== undefined && selected === row.key;
        const Tag = onSelect ? 'button' : 'div';

        return (
          <li key={row.key}>
            <Tag
              {...(onSelect ? { type: 'button', onClick: () => onSelect(row.key) } : {})}
              title={`${row.label} — ${row.value}${unit}${row.total ? ` sur ${row.total}` : ''}`}
              className={cx(
                'group grid w-full grid-cols-[minmax(5.5rem,34%)_1fr_auto] items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition-colors',
                onSelect && 'hover:bg-[var(--surface-2)]',
                active && 'bg-[var(--surface-2)]',
              )}
            >
              <span className="truncate text-[0.78rem] text-muted">{row.label}</span>

              <span className="relative block h-2.5 overflow-hidden rounded-full"
                style={{ background: 'var(--viz-track)' }}>
                {row.total ? (
                  <span
                    className="absolute inset-y-0 left-0 rounded-full opacity-30"
                    style={{ width: `${trackShare * 100}%`, background: 'var(--viz-grid)' }}
                  />
                ) : null}
                <span
                  className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ease-out"
                  style={{
                    width: `${share * 100}%`,
                    background: shade === 'scale' ? vizStep(i, rows.length) : 'var(--viz-3)',
                  }}
                />
              </span>

              <span className="tabular whitespace-nowrap text-[0.78rem] font-semibold">
                {row.value}{unit}
                {row.sub ? <span className="ml-1 font-normal text-faint">{row.sub}</span> : null}
              </span>
            </Tag>
          </li>
        );
      })}
    </ul>
  );
}
