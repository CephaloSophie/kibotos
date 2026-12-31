import { Fragment } from 'react';
import { Plus, UserRound } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { CategorySwitcher } from '../../features/categories/components/CategorySwitcher.jsx';
import { AppearanceButton } from './AppearanceButton.jsx';
import { DIAMONDS_PILL, DiamondsLink } from './DiamondsLink.jsx';
import { Logo } from './Logo.jsx';
import { RubriqueLink } from './RubriqueLink.jsx';
import { ThemeButton } from './ThemeButton.jsx';
import { NAV_GROUPS } from './navigation.js';

/** Tablette : rail étroit — toutes les rubriques à un geste, sans feuille. */
export function Rail({ theme, toggleTheme, onAdd, onAppearance }) {
  return (
    <aside className="tpl-rail" aria-label="Navigation principale">
      <Logo />
      <div className="mt-2"><CategorySwitcher variant="icon" /></div>
      <button
        type="button"
        onClick={onAdd}
        className="mt-2 grid size-12 shrink-0 place-items-center rounded-2xl grad-volt text-[var(--tpl-primary-fg,#070a14)] shadow-[var(--tpl-primary-shadow)] transition-transform active:scale-95"
        aria-label="Ajouter des cartes"
        title="Ajouter des cartes"
      >
        <Plus className="size-6" />
      </button>

      {NAV_GROUPS.map((group) => (
        <Fragment key={group.title}>
          <span className="tpl-rail-divider" role="separator" aria-label={group.title} />
          {group.items.map(({ to, also, label, short, icon: Icon }) => (
            <RubriqueLink key={to} to={to} also={also} className="tpl-rail-item" title={label}>
              <span className="tpl-rail-pill"><Icon className="size-5" /></span>
              <span className="w-full truncate px-0.5">{short}</span>
            </RubriqueLink>
          ))}
        </Fragment>
      ))}

      <div className="mt-auto flex shrink-0 flex-col items-center gap-0.5 pt-2">
        <DiamondsLink className={DIAMONDS_PILL} />
        <NavLink to="/compte" className="tpl-rail-item" title="Mon compte">
          <span className="tpl-rail-pill"><UserRound className="size-5" /></span>
          <span className="w-full truncate px-0.5">Compte</span>
        </NavLink>
        <AppearanceButton onAppearance={onAppearance} />
        <ThemeButton theme={theme} toggleTheme={toggleTheme} />
      </div>
    </aside>
  );
}
