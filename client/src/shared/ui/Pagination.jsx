import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button.jsx';
import { cx } from './cx.js';

export function Pagination({ meta, onPage, className }) {
  if (!meta || meta.pages <= 1) return null;
  const { page, pages } = meta;

  const numbers = [];
  const push = (n) => { if (!numbers.includes(n) && n >= 1 && n <= pages) numbers.push(n); };
  push(1);
  for (let n = page - 1; n <= page + 1; n++) push(n);
  push(pages);
  numbers.sort((a, b) => a - b);

  return (
    <nav className={cx('flex flex-wrap items-center justify-center gap-1.5', className)} aria-label="Pagination">
      <Button variant="ghost" size="icon" disabled={!meta.hasPrev} onClick={() => onPage(page - 1)} aria-label="Page précédente">
        <ChevronLeft className="size-4" />
      </Button>

      {numbers.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - numbers[i - 1] > 1 && <span className="px-0.5 text-faint">…</span>}
          <button
            type="button"
            onClick={() => onPage(n)}
            aria-current={n === page ? 'page' : undefined}
            className={cx(
              'tabular h-9 min-w-9 pointer-coarse:h-10 pointer-coarse:min-w-10 rounded-xl px-2.5 text-sm font-medium transition-all duration-200',
              n === page
                ? 'grad-volt text-[var(--tpl-primary-fg,#070a14)] font-semibold'
                : 'text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text-1)]',
            )}
          >
            {n}
          </button>
        </span>
      ))}

      <Button variant="ghost" size="icon" disabled={!meta.hasNext} onClick={() => onPage(page + 1)} aria-label="Page suivante">
        <ChevronRight className="size-4" />
      </Button>
    </nav>
  );
}
