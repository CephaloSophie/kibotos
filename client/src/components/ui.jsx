import { createContext, forwardRef, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { usePresence, useTemplate } from '../templates/TemplateProvider.jsx';

export const cx = (...parts) => parts.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ bouton */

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

const SIZES = {
  xs: 'tpl-hit h-7 px-2.5 text-xs rounded-lg gap-1',
  sm: 'tpl-hit h-9 px-3 text-sm rounded-xl gap-1.5',
  md: 'h-11 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-5 text-[0.95rem] rounded-2xl gap-2',
  icon: 'tpl-hit h-9 w-9 rounded-xl',
  iconSm: 'tpl-hit h-7 w-7 rounded-lg',
  iconLg: 'h-11 w-11 rounded-xl',
};

export function Button({
  variant = 'secondary', size = 'md', className, loading, disabled, children, as: As = 'button', ...rest
}) {
  return (
    <As
      className={cx(
        'inline-flex items-center justify-center whitespace-nowrap transition-all duration-200',
        'disabled:opacity-45 disabled:pointer-events-none select-none',
        VARIANTS[variant], SIZES[size], className,
      )}
      disabled={As === 'button' ? disabled || loading : undefined}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : children}
    </As>
  );
}

/* ------------------------------------------------------------------ badges */

export function Badge({ tone = 'neutral', className, children, title }) {
  const tones = {
    neutral: 'bg-[var(--surface-3)] text-[var(--text-2)] border-[var(--line)]',
    volt: 'bg-volt-400/14 text-accent border-volt-400/30',
    aqua: 'bg-aqua-500/14 text-aqua border-aqua-500/30',
    mint: 'bg-mint-500/14 text-mint border-mint-500/30',
    rose: 'bg-rose-500/14 text-rose border-rose-500/30',
    violet: 'bg-violet-500/14 text-violet border-violet-500/30',
  };
  return (
    <span
      title={title}
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.68rem] font-medium leading-tight',
        tones[tone] ?? tones.neutral, className,
      )}
    >
      {children}
    </span>
  );
}

/** Pastille cliquable (filtres, tags, tri). */
export function Chip({ active, onClick, className, children, count: n, tone, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cx(
        'tpl-hit inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.8rem] font-medium',
        'transition-all duration-200',
        active
          ? 'border-[var(--tpl-selected-border)] bg-[var(--tpl-selected-bg)] text-[var(--tpl-selected-fg)]'
          : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)] hover:border-[var(--line-strong)] hover:text-[var(--text-1)]',
        className,
      )}
    >
      {children}
      {n !== undefined && (
        <span className={cx(
          'tabular rounded-full px-1.5 py-px text-[0.68rem]',
          active ? 'bg-volt-400/20 text-accent' : 'bg-[var(--surface-3)] text-[var(--text-3)]',
          tone,
        )}>
          {n}
        </span>
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ champs */

export function Field({ label, hint, error, className, children, id }) {
  return (
    <label htmlFor={id} className={cx('block', className)}>
      {label && (
        <span className="mb-1.5 block text-[0.78rem] font-medium text-[var(--text-2)]">{label}</span>
      )}
      {children}
      {error ? (
        <span className="mt-1.5 block text-[0.75rem] text-rose">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[0.75rem] text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

const fieldBase =
  'w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface-2)] px-3.5 text-[0.9rem] ' +
  'text-[var(--text-1)] placeholder:text-[var(--text-3)] transition-colors duration-200 ' +
  'hover:border-[var(--text-3)] focus:border-[var(--accent)] focus:bg-[var(--surface-1)] focus:outline-none ' +
  'focus:ring-4 focus:ring-[var(--accent-soft)]';

export const Input = forwardRef(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx(fieldBase, 'h-11', className)} {...rest} />;
});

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

export const Textarea = ({ className, ...rest }) => (
  <textarea className={cx(fieldBase, 'min-h-24 py-2.5 leading-relaxed', className)} {...rest} />
);

export function Switch({ checked, onChange, label, id }) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cx(
        'tpl-hit inline-flex items-center gap-2.5 rounded-full p-0.5 transition-colors duration-200',
        'border', checked ? 'border-volt-400/50 bg-volt-400/20' : 'border-[var(--line)] bg-[var(--surface-2)]',
        'h-7 w-12 relative shrink-0',
      )}
      title={label}
    >
      <span
        className={cx(
          'absolute top-0.5 size-5 rounded-full transition-all duration-300',
          checked ? 'left-[1.55rem] grad-volt' : 'left-0.5 bg-[var(--text-3)]',
        )}
      />
    </button>
  );
}

/* ----------------------------------------------------------------- modales */

/**
 * Fenêtre. Sa présentation vient du modèle d'affichage, selon l'appareil :
 * fenêtre centrée, feuille qui monte du bas, ou plein écran.
 *
 * `phone="full"` force le plein écran sur téléphone — pour une saisie longue,
 * où le clavier mange déjà la moitié de la hauteur.
 */
export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md', bodyClass, phone = 'sheet' }) {
  const { profile, device } = useTemplate();
  const { mounted, state } = usePresence(open);

  /*
   * Pendant l'animation de sortie, la fenêtre montre ce qu'elle montrait
   * ouverte : le parent a souvent déjà effacé la donnée affichée (la carte
   * sélectionnée…), et le contenu ne doit pas se rendre sans elle.
   */
  const last = useRef(null);
  if (open) last.current = { title, subtitle, children, footer };
  const view = open ? { title, subtitle, children, footer } : (last.current ?? { title, subtitle, children, footer });

  useEffect(() => {
    if (!open) return undefined;
    // Échap ferme d'abord un éventuel visuel plein écran posé par-dessus.
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[data-zoom-layer]')) return;
      onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const onPhone = device === 'phone' || device === 'phoneLandscape';
  const presentation = phone === 'full' && onPhone ? 'fullscreen' : profile.modal;

  return createPortal(
    <div className="tpl-overlay" data-presentation={presentation} data-size={size} data-state={state}>
      <div className="tpl-scrim" onClick={onClose} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label={view.title} className="tpl-panel">
        {/* Poignée de la feuille : visible seulement en présentation « feuille ». */}
        <button type="button" className="tpl-sheet-handle" onClick={onClose} tabIndex={-1} aria-hidden />

        <header className="flex shrink-0 items-start gap-3 border-b border-[var(--line)] px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold sm:text-xl">{view.title}</h2>
            {view.subtitle && <p className="mt-0.5 truncate text-[0.82rem] text-muted">{view.subtitle}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fermer">
            <X className="size-5" />
          </Button>
        </header>

        <div className={cx('min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6', bodyClass)}>
          {view.children}
        </div>

        {view.footer && (
          <footer className="shrink-0 border-t border-[var(--line)] bg-[var(--surface-2)]/60 px-5 py-3.5 sm:px-6">
            {view.footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------- notifications */

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const idRef = useRef(0);

  const push = useCallback((message, tone = 'info', ms = 3600) => {
    const id = ++idRef.current;
    setItems((list) => [...list, { id, message, tone }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), ms);
  }, []);

  const value = useMemo(() => Object.assign(push, {
    success: (m) => push(m, 'success'),
    error: (m) => push(m, 'error', 5200),
    info: (m) => push(m, 'info'),
  }), [push]);

  const tones = {
    success: 'border-mint-500/40 bg-mint-500/12 text-mint',
    error: 'border-rose-500/40 bg-rose-500/12 text-rose',
    info: 'border-[var(--line-strong)] bg-[var(--surface-2)] text-[var(--text-1)]',
  };

  return (
    <ToastCtx.Provider value={value}>
      {children}
      {/* Position verticale : le modèle la règle (au-dessus des onglets s'il y en a). */}
      <div className="tpl-toasts inset-x-0 flex flex-col items-center gap-2 px-4 sm:right-6 sm:left-auto sm:items-end">
        {items.map((t) => (
          <div
            key={t.id}
            className={cx(
              'glass pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3',
              'text-[0.85rem] font-medium shadow-lift anim-pop',
              tones[t.tone],
            )}
          >
            {t.tone === 'success' && <Check className="size-4 shrink-0" />}
            <span className="min-w-0">{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ------------------------------------------------------------- pagination */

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
              'tabular h-9 min-w-9 rounded-xl px-2.5 text-sm font-medium transition-all duration-200',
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

/* ----------------------------------------------------------------- divers */

export function ProgressBar({ value = 0, className, tone = 'volt' }) {
  const tones = {
    volt: 'grad-volt',
    aqua: 'bg-gradient-to-r from-aqua-400 to-aqua-600',
    mint: 'bg-gradient-to-r from-mint-400 to-mint-500',
  };
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]', className)}>
      <div
        className={cx('h-full rounded-full transition-all duration-700', tones[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function ProgressRing({ value = 0, size = 64, stroke = 6, children, tone = 'var(--color-volt-400)' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          style={{ transition: 'stroke-dashoffset 0.8s var(--ease-out-soft)' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-16 text-center anim-rise', className)}>
      {Icon && (
        <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]">
          <Icon className="size-6 text-[var(--text-3)]" />
        </div>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-[0.85rem] text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const Spinner = ({ className }) => (
  <Loader2 className={cx('size-5 animate-spin text-[var(--text-3)]', className)} />
);

export function SkeletonGrid({ n = 12 }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-[var(--line)]">
          <div className="card-ratio skeleton" />
          <div className="space-y-2 p-3">
            <div className="skeleton h-3 w-2/3 rounded" />
            <div className="skeleton h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Statistique compacte réutilisée dans les en-têtes et le tableau de bord. */
export function Stat({ label, value, sub, icon: Icon, tone = 'neutral', className }) {
  const tones = {
    neutral: 'text-[var(--text-1)]',
    volt: 'text-accent',
    aqua: 'text-aqua',
    mint: 'text-mint',
    rose: 'text-rose',
  };
  return (
    <div className={cx('surface rounded-2xl p-4', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.72rem] font-medium uppercase tracking-wide text-faint">{label}</span>
        {Icon && <Icon className="size-4 shrink-0 text-[var(--text-3)]" />}
      </div>
      <div className={cx('tabular mt-2 font-display text-2xl font-semibold leading-none', tones[tone])}>
        {value}
      </div>
      {sub && <div className="mt-1.5 text-[0.76rem] text-muted">{sub}</div>}
    </div>
  );
}
