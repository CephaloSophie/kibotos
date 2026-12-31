import { LayoutGrid } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';

/** Pastille d'une catégorie : son icône sur sa couleur. */
export function CategoryMark({ category, size = 'md' }) {
  const color = category?.color ?? '#7c8aa5';
  return (
    <span
      className={cx(
        'grid shrink-0 place-items-center',
        size === 'sm' ? 'size-7 rounded-lg text-[0.9rem]' : 'size-9 rounded-xl text-lg',
      )}
      style={{ background: `${color}2e`, boxShadow: `inset 0 0 0 1px ${color}66` }}
      aria-hidden
    >
      {category ? (category.icon ?? category.name.slice(0, 1)) : <LayoutGrid className="size-4 text-[var(--text-2)]" />}
    </span>
  );
}
