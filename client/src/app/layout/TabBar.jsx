import { Ellipsis, Plus } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { RubriqueLink } from './RubriqueLink.jsx';
import { MOBILE_REST, MOBILE_TABS } from './navigation.js';

/*
 * Téléphone : quatre onglets, le bouton d'ajout au milieu, et tout le reste
 * dans une feuille groupée.
 */
export function TabBar({ onAdd, more, onMore }) {
  const location = useLocation();
  const inRest = MOBILE_REST.some((g) => g.items.some((n) => location.pathname.startsWith(n.to)));

  return (
    <nav className="tpl-tabbar" aria-label="Navigation principale">
      <div className="tpl-tabbar-row">
        {MOBILE_TABS.slice(0, 2).map(({ to, also, short, icon: Icon }) => (
          <MobileTab key={to} to={to} also={also} label={short} Icon={Icon} />
        ))}

        <div className="relative">
          <button
            type="button"
            onClick={onAdd}
            className="absolute -top-5 left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-2xl grad-volt text-[var(--tpl-primary-fg,#070a14)] shadow-[var(--tpl-primary-shadow)] transition-transform active:scale-95"
            aria-label="Ajouter des cartes"
          >
            <Plus className="size-7" />
          </button>
        </div>

        {MOBILE_TABS.slice(2, 4).map(({ to, also, short, icon: Icon }) => (
          <MobileTab key={to} to={to} also={also} label={short} Icon={Icon} />
        ))}

        <button
          type="button"
          onClick={onMore}
          aria-haspopup="dialog"
          aria-expanded={more}
          aria-current={inRest ? 'page' : undefined}
          className="tpl-tab"
        >
          <span className="tpl-tab-pill"><Ellipsis className="size-5" /></span>
          Plus
        </button>
      </div>
    </nav>
  );
}

function MobileTab({ to, also, label, Icon }) {
  return (
    <RubriqueLink to={to} also={also} className="tpl-tab">
      {/* La pastille dit l'onglet courant sans compter sur la seule couleur. */}
      <span className="tpl-tab-pill"><Icon className="size-5" /></span>
      <span className="max-w-full truncate px-0.5">{label}</span>
    </RubriqueLink>
  );
}
