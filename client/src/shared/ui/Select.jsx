import { ChevronRight } from 'lucide-react';
import { cx } from './cx.js';
import { fieldBase } from './fieldBase.js';

export const Select = ({ className, children, ...rest }) => (
  <div className="relative">
    <select
      className={cx(fieldBase, 'h-11 appearance-none pr-9 cursor-pointer', className)}
      {...rest}
    >
      {children}
    </select>
    <ChevronRight className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 rotate-90 text-[var(--text-3)]" />
  </div>
);
