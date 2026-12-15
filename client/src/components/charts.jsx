import { useId, useMemo, useState } from 'react';
import { cx } from './ui.jsx';

/**
 * Graphiques du tableau de bord, en SVG, sans dépendance.
 *
 * Trois règles tenues partout :
 *
 * - **une seule teinte par graphique** — toutes les mesures ici sont des
 *   grandeurs, jamais des identités : la couleur dit « plus » ou « moins »,
 *   pas « qui » ;
 * - **chaque barre porte sa valeur écrite** — sur fond clair, les premiers pas
 *   de l'échelle passent sous 3:1 de contraste ; rien ne doit se lire à la
 *   couleur seule ;
 * - **axes et grilles en retrait** — ce sont les données qu'on regarde.
 */

const VIZ = ['var(--viz-1)', 'var(--viz-2)', 'var(--viz-3)', 'var(--viz-4)', 'var(--viz-5)'];

/** Pas de l'échelle séquentielle : `rank` sur `total`, du plus faible au plus fort. */
export const vizStep = (rank, total) => {
  if (total <= 1) return VIZ[2];
  const i = Math.round((rank / (total - 1)) * (VIZ.length - 1));
  return VIZ[Math.max(0, Math.min(VIZ.length - 1, i))];
};

/* ------------------------------------------------------- barres classées */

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

/* ------------------------------------------------------------- courbe */

/**
 * Évolution dans le temps : une aire, une seule série, survol au pointeur.
 *
 * `points` : `{ label, value }`, déjà ordonnés.
 */
export function AreaTrend({ points, height = 120, unit = '', className, emptyLabel = 'Rien à afficher' }) {
  const gradientId = useId();
  const [hover, setHover] = useState(null);

  const geometry = useMemo(() => {
    if (!points?.length) return null;
    const w = 600;
    const h = height;
    const pad = 10;
    const max = Math.max(1, ...points.map((p) => p.value));
    const step = points.length > 1 ? (w - pad * 2) / (points.length - 1) : 0;
    const xy = points.map((p, i) => ({
      ...p,
      x: pad + i * step,
      y: h - pad - ((p.value / max) * (h - pad * 2)),
    }));
    const line = xy.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const area = `${line} L${xy[xy.length - 1].x.toFixed(1)} ${h - pad} L${xy[0].x.toFixed(1)} ${h - pad} Z`;
    return { w, h, pad, max, xy, line, area };
  }, [points, height]);

  if (!geometry) {
    return <p className={cx('py-6 text-center text-[0.8rem] text-faint', className)}>{emptyLabel}</p>;
  }

  const { w, h, xy, line, area } = geometry;
  const active = hover === null ? null : xy[hover];

  return (
    <div className={cx('relative', className)}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        style={{ height }}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Évolution : ${points.map((p) => `${p.label} ${p.value}${unit}`).join(', ')}`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientX - box.left) / box.width;
          const i = Math.round(ratio * (xy.length - 1));
          setHover(Math.max(0, Math.min(xy.length - 1, i)));
        }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--viz-3)" stopOpacity="0.38" />
            <stop offset="100%" stopColor="var(--viz-3)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} fill="none" stroke="var(--viz-3)" strokeWidth="2"
          strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />

        {active ? (
          <>
            <line x1={active.x} x2={active.x} y1={6} y2={h - 6}
              stroke="var(--viz-grid)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <circle cx={active.x} cy={active.y} r="4.5"
              fill="var(--viz-4)" stroke="var(--surface-1)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </>
        ) : null}
      </svg>

      <div className="mt-1 flex items-center justify-between text-[0.72rem] text-faint">
        <span>{points[0].label}</span>
        <span className={cx('tabular font-semibold transition-opacity', active ? 'text-[var(--text-1)]' : 'opacity-0')}>
          {active ? `${active.label} · ${active.value}${unit}` : '—'}
        </span>
        <span>{points[points.length - 1].label}</span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- part remplie */

/** Deux parts d'un tout — possédé / manquant — avec les deux chiffres écrits. */
export function SplitBar({ owned = 0, missing = 0, labels = ['possédées', 'manquantes'], className }) {
  const total = Math.max(1, owned + missing);
  const share = (owned / total) * 100;

  return (
    <div className={className}>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full"
        style={{ background: 'var(--viz-track)' }}>
        <span className="h-full rounded-l-full transition-[width] duration-500"
          style={{ width: `${share}%`, background: 'var(--viz-3)' }} />
        <span className="h-full flex-1 rounded-r-full" style={{ background: 'var(--viz-track)' }} />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[0.76rem]">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: 'var(--viz-3)' }} />
          <span className="tabular font-semibold">{owned}</span>
          <span className="text-faint">{labels[0]}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="tabular font-semibold">{missing}</span>
          <span className="text-faint">{labels[1]}</span>
          <span className="size-2 rounded-full" style={{ background: 'var(--viz-track)' }} />
        </span>
      </div>
    </div>
  );
}
