import { dateLong } from '../api.js';
import { Badge, cx } from '../components/ui.jsx';
import { STATUS } from './adminApi.js';

export function StatusBadge({ status }) {
  const s = STATUS[status] ?? { label: status, tone: 'neutral' };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** « Par Ameur, le 17 décembre 2026 à 21:04 » : qui, et quand. */
export function Signature({ by, at, verb = 'Par', className }) {
  if (!by && !at) return null;
  return (
    <span className={cx('text-[0.74rem] text-faint', className)}>
      {verb} <strong className="font-semibold text-[var(--text-2)]">{by?.displayName ?? by?.username ?? 'Système'}</strong>
      {at && <> · {dateLong(at)}</>}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-[1.5rem] font-semibold tracking-tight sm:text-[1.7rem]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[0.86rem] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({ title, actions, children, className }) {
  return (
    <section className={cx('surface rounded-2xl border border-[var(--line)]', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          {title && <h2 className="font-display text-[1rem] font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function CategoryLabel({ category }) {
  if (!category) return <span className="text-faint">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="grid size-5 place-items-center rounded-md text-[0.7rem]"
        style={{ background: `${category.color ?? '#7c8aa5'}33` }}
        aria-hidden
      >
        {category.icon ?? category.name?.slice(0, 1)}
      </span>
      {category.name}
    </span>
  );
}
