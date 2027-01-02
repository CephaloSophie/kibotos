import { useEffect } from 'react';
import { X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Button } from '../../shared/ui/Button.jsx';
import { cx } from '../../shared/ui/cx.js';
import { usePresence } from '../../templates/usePresence.js';
import { VERSION } from '../version.js';
import { AppearanceButton } from './AppearanceButton.jsx';
import { SheetAccount } from './SheetAccount.jsx';
import { ThemeButton } from './ThemeButton.jsx';
import { MOBILE_REST } from './navigation.js';

/** Feuille « Plus » : le reste de l'application, rangé par groupes. */
export function MoreSheet({ open, onClose, theme, toggleTheme, onAppearance }) {
  const { mounted, state } = usePresence(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  return (
    <div className="tpl-overlay" data-presentation="sheet" data-size="md" data-state={state}>
      <div className="tpl-scrim" onClick={onClose} aria-hidden />
      <div className="tpl-panel" role="dialog" aria-modal="true" aria-label="Toute la navigation">
        <button type="button" className="tpl-sheet-handle" onClick={onClose} tabIndex={-1} aria-hidden />
        <div className="flex shrink-0 items-center justify-between gap-2 px-4 pb-2">
          <h2 className="font-display text-[1.05rem] font-semibold">Tout Kibôtos</h2>
          <div className="flex items-center gap-1">
            <AppearanceButton onAppearance={onAppearance} />
            <ThemeButton theme={theme} toggleTheme={toggleTheme} />
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fermer">
              <X className="size-4" />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-5 pt-1">
          {MOBILE_REST.map((group) => (
            <section key={group.title}>
              <p className="px-1 pb-1.5 text-[0.75rem] font-semibold uppercase tracking-wider text-faint">
                {group.title}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map(({ to, label, hint, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onClose}
                    className={({ isActive }) => cx(
                      'flex min-h-[4.25rem] flex-col justify-center gap-1 rounded-2xl border px-3 py-2.5 transition-colors',
                      isActive
                        ? 'border-[var(--tpl-selected-border)] bg-[var(--tpl-selected-bg)] text-[var(--tpl-selected-fg)]'
                        : 'border-[var(--line)] bg-[var(--surface-2)]/60 text-[var(--text-1)] active:bg-[var(--surface-3)]',
                    )}
                  >
                    <span className="flex items-start gap-2">
                      <Icon className="mt-[3px] size-[1.05rem] shrink-0" />
                      {/* Le nom ne se tronque pas : il passe à la ligne. */}
                      <span className="text-[0.86rem] font-semibold leading-tight">{label}</span>
                    </span>
                    <span className="line-clamp-2 text-[0.72rem] leading-tight text-muted">{hint}</span>
                  </NavLink>
                ))}
              </div>
            </section>
          ))}
          <SheetAccount onClose={onClose} />
          <p className="px-1 text-center text-[0.72rem] tabular-nums text-faint">Kibôtos · version {VERSION}</p>
        </div>
      </div>
    </div>
  );
}
