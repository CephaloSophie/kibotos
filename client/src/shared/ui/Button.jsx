import { Loader2 } from 'lucide-react';
import { cx } from './cx.js';

const VARIANTS = {
  primary:
    'grad-volt text-[var(--tpl-primary-fg,#070a14)] font-semibold shadow-[var(--tpl-primary-shadow)] hover:brightness-105 active:brightness-95',
  secondary:
    'bg-[var(--surface-2)] text-[var(--text-1)] border border-[var(--line)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-3)]',
  ghost:
    'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--surface-2)]',
  outline:
    'border border-[var(--line-strong)] text-[var(--text-1)] hover:bg-[var(--surface-2)]',
  danger:
    'bg-rose-500/12 text-rose border border-rose-500/35 hover:bg-rose-500/20',
  success:
    'bg-mint-500/14 text-mint border border-mint-500/35 hover:bg-mint-500/22',
};

/** Au doigt, aucune cible sous 40 px ; `tpl-hit` l'étend encore quand la place le permet. */
const SIZES = {
  xs: 'tpl-hit h-7 px-2.5 text-xs rounded-lg gap-1 pointer-coarse:h-10',
  sm: 'tpl-hit h-9 px-3 text-sm rounded-xl gap-1.5 pointer-coarse:h-10',
  md: 'h-11 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-5 text-[0.95rem] rounded-2xl gap-2',
  icon: 'tpl-hit size-9 rounded-xl pointer-coarse:size-10',
  iconSm: 'tpl-hit size-7 rounded-lg pointer-coarse:size-10',
  iconLg: 'h-11 w-11 rounded-xl',
};

export function Button({
  variant = 'secondary', size = 'md', className, loading, disabled, children, as: As = 'button', ...rest
}) {
  return (
    <As
      className={cx(
        'inline-flex items-center justify-center whitespace-nowrap transition-all duration-200',
        'disabled:opacity-60 disabled:pointer-events-none select-none',
        VARIANTS[variant], SIZES[size], className,
      )}
      disabled={As === 'button' ? disabled || loading : undefined}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : children}
    </As>
  );
}
