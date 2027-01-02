import { Plus } from 'lucide-react';
import { CategorySwitcher } from '../../features/categories/components/CategorySwitcher.jsx';
import { count, moneyShort } from '../../shared/format/numbers.js';
import { Button } from '../../shared/ui/Button.jsx';
import { ProgressBar } from '../../shared/ui/ProgressBar.jsx';
import { cx } from '../../shared/ui/cx.js';
import { VERSION } from '../version.js';
import { AccountLink } from './AccountLink.jsx';
import { AppearanceButton } from './AppearanceButton.jsx';
import { DIAMONDS_PILL, DiamondsLink } from './DiamondsLink.jsx';
import { Logo } from './Logo.jsx';
import { RubriqueLink } from './RubriqueLink.jsx';
import { ThemeButton } from './ThemeButton.jsx';
import { NAV_GROUPS } from './navigation.js';

/** Ordinateur : barre latérale complète, groupée. */
export function Sidebar({ theme, toggleTheme, onAdd, onAppearance, stats }) {
  return (
    <aside className="tpl-sidebar" aria-label="Navigation principale">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <Logo />
        <div className="min-w-0">
          <div className="truncate font-display text-[0.98rem] font-semibold leading-tight">Kibôtos</div>
          <div className="truncate text-[0.72rem] text-faint">Le coffre de vos collections</div>
          <div className="truncate text-[0.75rem] tabular-nums text-faint">Version {VERSION}</div>
        </div>
      </div>

      <div className="space-y-3 px-4">
        <CategorySwitcher />
        <Button variant="primary" size="lg" className="w-full" onClick={onAdd}>
          <Plus className="size-5" /> Ajouter des cartes
        </Button>
      </div>

      <nav className="mt-5 flex-1 space-y-4 overflow-y-auto px-3 pb-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-[0.75rem] font-semibold uppercase tracking-wider text-faint">
              {group.title}
            </p>
            {group.items.map(({ to, also, label, icon: Icon }) => (
              <RubriqueLink
                key={to}
                to={to}
                also={also}
                className={({ isActive }) => cx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.88rem] font-medium transition-colors duration-200',
                  isActive
                    ? 'bg-[var(--tpl-selected-bg)] font-semibold text-[var(--tpl-selected-fg)] shadow-[inset_0_0_0_1px_var(--tpl-selected-border)]'
                    : 'text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text-1)]',
                )}
              >
                <Icon className="size-[1.1rem] shrink-0" />
                <span className="truncate">{label}</span>
              </RubriqueLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Progression globale, toujours visible. */}
      {stats && (
        <div className="m-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/70 p-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[0.72rem] uppercase tracking-wide text-faint">Séries suivies</span>
            <span className="tabular text-[0.82rem] font-semibold">
              {stats.tracked.completion}%
            </span>
          </div>
          <ProgressBar value={stats.tracked.completion} className="mt-2" />
          <div className="tabular mt-2.5 flex items-baseline justify-between text-[0.74rem] text-muted">
            <span>{count(stats.tracked.owned)} / {count(stats.tracked.catalog)} cartes</span>
            <span className="font-semibold text-accent">{moneyShort(stats.value.ownedEur)}</span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-1 border-t border-[var(--line)] px-3 py-3">
        <AccountLink />
        <span className="flex items-center gap-0.5">
          <DiamondsLink className={DIAMONDS_PILL} />
          <AppearanceButton onAppearance={onAppearance} />
          <ThemeButton theme={theme} toggleTheme={toggleTheme} />
        </span>
      </div>
    </aside>
  );
}
