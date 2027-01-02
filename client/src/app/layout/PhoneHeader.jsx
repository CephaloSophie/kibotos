import { CategorySwitcher } from '../../features/categories/components/CategorySwitcher.jsx';
import { count, moneyShort } from '../../shared/format/numbers.js';
import { Logo } from './Logo.jsx';
import { ThemeButton } from './ThemeButton.jsx';

/** Téléphone : en-tête compact. */
export function PhoneHeader({ theme, toggleTheme, stats }) {
  return (
    <header className="tpl-header gap-2">
      <Logo small />
      <div className="min-w-0 flex-1">
        <CategorySwitcher variant="compact" />
      </div>
      {stats && (
        <div className="tabular hidden shrink-0 text-right text-[0.75rem] leading-tight text-faint min-[400px]:block">
          {count(stats.cards.owned)} cartes<br />{moneyShort(stats.value.ownedEur)}
        </div>
      )}
      <ThemeButton theme={theme} toggleTheme={toggleTheme} />
    </header>
  );
}
