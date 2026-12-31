import { Loader2 } from 'lucide-react';
import { cx } from './cx.js';

export const Spinner = ({ className }) => (
  <Loader2 className={cx('size-5 animate-spin text-[var(--text-3)]', className)} />
);
