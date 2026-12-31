import { useId, useMemo, useState } from 'react';
import { cx } from '../ui/cx.js';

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
