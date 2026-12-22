import { Fragment, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Boxes, ClipboardCheck, Download, Ellipsis, Gem, Layers,
  LayoutDashboard, ListChecks, LogOut, Moon, Palette, Plus, Sun, Sparkles, UserRound, X,
} from 'lucide-react';
import { count, moneyShort } from '../api.js';
import { useDailyDiamonds, useEconomy, useStats, useTheme } from '../hooks.js';
import { Button, Modal, ProgressBar, cx, useToast } from './ui.jsx';
import { AddCardsModal } from './AddCardsModal.jsx';
import { usePresence, useTemplate } from '../templates/TemplateProvider.jsx';
import { RouteTransition } from '../templates/RouteTransition.jsx';
import { TemplatePicker } from '../templates/TemplatePicker.jsx';
import { useAuth } from '../auth.jsx';
import { CategorySwitcher } from './CategorySwitcher.jsx';
import { VERSION } from '../version.js';

/*
 * Navigation, rangée par groupes, les mêmes partout — barre latérale comme
 * téléphone : ce qu'on possède, et le catalogue avec les outils.
 *
 * Doublons et favoris sont des filtres de « Mes cartes » ; on cède une carte
 * depuis sa fiche, et l'historique s'ouvre depuis « Mes cartes » et « Mon
 * compte ». Leurs pages restent, rattachées à « Mes cartes » (`also`) : elles
 * n'encombrent plus la navigation principale (2.2.0).
 */
const NAV_GROUPS = [
  {
    title: 'Ma collection',
    items: [
      { to: '/', label: 'Tableau de bord', short: 'Accueil', icon: LayoutDashboard, hint: 'Vos chiffres d\'un coup d\'œil' },
      { to: '/mes-series', label: 'Mes séries', short: 'Séries', icon: Layers, hint: 'Celles que vous faites' },
      {
        to: '/collection', label: 'Mes cartes', short: 'Cartes', icon: Sparkles, hint: 'Doublons, favoris, historique',
        also: ['/doublons', '/favoris', '/historique', '/echanges'],
      },
      { to: '/inventaire', label: 'Inventaire', short: 'Inventaire', icon: ClipboardCheck, hint: 'Confronter aux vraies cartes' },
    ],
  },
  {
    title: 'Catalogue et outils',
    items: [
      { to: '/series', label: 'Catalogue des séries', short: 'Catalogue', icon: Boxes, hint: 'Toutes les séries existantes' },
      { to: '/import', label: 'Importer / sauvegarder', short: 'Import', icon: Download, hint: 'Fichiers et sauvegardes' },
      { to: '/fonctionnalites', label: 'Fonctionnalités', short: 'Aide', icon: ListChecks, hint: 'Tout ce que fait l\'application' },
    ],
  },
];

const NAV = NAV_GROUPS.flatMap((g) => g.items);
const byPath = (path) => NAV.find((n) => n.to === path);

/*
 * Onglets (téléphone) : quatre onglets autour du bouton d'ajout — deux de
 * chaque côté — et le reste dans la feuille « Plus ».
 */
const MOBILE_TABS = ['/', '/mes-series', '/collection', '/series'].map(byPath);
const MOBILE_REST = NAV_GROUPS
  .map((g) => ({ ...g, items: g.items.filter((n) => !MOBILE_TABS.includes(n)) }))
  .filter((g) => g.items.length);

const sous = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

/** Lien de rubrique : allumé sur sa page et sur les pages qui lui sont rattachées (`also`). */
function RubriqueLink({ to, also, className, children, ...rest }) {
  const { pathname } = useLocation();
  const actif = to === '/' ? pathname === '/' : [to, ...(also ?? [])].some((p) => sous(pathname, p));
  return (
    <Link
      to={to}
      aria-current={actif ? 'page' : undefined}
      className={typeof className === 'function' ? className({ isActive: actif }) : className}
      {...rest}
    >
      {children}
    </Link>
  );
}

/**
 * Coquille de l'application. La navigation suit le modèle d'affichage, selon
 * l'appareil (`profile.nav`) :
 * - `sidebar` — barre latérale complète (ordinateur) ;
 * - `rail`    — colonne étroite, icône et nom court (tablette) ;
 * - `tabs`    — en-tête compact et onglets en bas (téléphone).
 */
export function Layout({ children }) {
  const [theme, toggleTheme] = useTheme();
  const { profile } = useTemplate();
  const nav = profile.nav;
  const [adding, setAdding] = useState(false);
  const [more, setMore] = useState(false);
  const [appearance, setAppearance] = useState(false);
  const { data: stats } = useStats();
  const toast = useToast();
  useDailyDiamonds((n) => toast.success(`+${count(n)} diamant${n > 1 ? 's' : ''} pour votre connexion du jour`));
  const location = useLocation();

  /* La série courante alimente la fenêtre d'ajout quand on est sur sa page. */
  const seriesMatch = location.pathname.match(/^\/series\/([a-f\d]{24})/i);

  // Une rotation qui quitte les onglets ferme la feuille « Plus ».
  useEffect(() => { if (nav !== 'tabs') setMore(false); }, [nav]);

  const shared = {
    theme,
    toggleTheme,
    onAdd: () => setAdding(true),
    onAppearance: () => { setMore(false); setAppearance(true); },
  };

  return (
    <div className="relative z-10 min-h-dvh">
      {nav === 'sidebar' && <Sidebar {...shared} stats={stats} />}
      {nav === 'rail' && <Rail {...shared} />}
      {nav === 'tabs' && <PhoneHeader {...shared} stats={stats} />}

      <main className="tpl-main">
        <div className="tpl-page">
          <RouteTransition>{children}</RouteTransition>
        </div>
      </main>

      {nav === 'tabs' && (
        <>
          <TabBar onAdd={shared.onAdd} more={more} onMore={() => setMore(true)} />
          <MoreSheet open={more} onClose={() => setMore(false)} {...shared} />
        </>
      )}

      <Modal
        open={appearance}
        onClose={() => setAppearance(false)}
        title="Apparence"
        subtitle="Thème et modèle d'affichage, pour tous les écrans"
        size="md"
      >
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-[0.78rem] font-medium text-[var(--text-2)]">Thème</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'dark', label: 'Sombre', icon: Moon },
                { key: 'light', label: 'Clair', icon: Sun },
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={theme === key}
                  onClick={() => { if (theme !== key) toggleTheme(); }}
                  className={cx(
                    'flex min-h-11 items-center justify-center gap-2 rounded-xl border text-[0.86rem] font-medium transition-colors',
                    theme === key
                      ? 'border-[var(--tpl-selected-border)] bg-[var(--tpl-selected-bg)] text-[var(--tpl-selected-fg)]'
                      : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)] hover:text-[var(--text-1)]',
                  )}
                >
                  <Icon className="size-4" /> {label}
                </button>
              ))}
            </div>
          </fieldset>
          <TemplatePicker />
          <p className="text-[0.74rem] text-faint">
            Le modèle règle les couleurs, la typographie, les animations et la disposition sur
            chaque appareil. Il est décrit dans <code className="text-[var(--text-2)]">client/src/templates/</code>,
            où l'on peut en éditer un ou en dupliquer un.
          </p>
        </div>
      </Modal>

      <AddCardsModal
        open={adding}
        onClose={() => setAdding(false)}
        seriesId={seriesMatch?.[1]}
      />
    </div>
  );
}

/* ------------------------------------------------------------ morceaux */

function Logo({ small }) {
  return (
    <span className={cx(
      'grid shrink-0 place-items-center grad-volt font-display font-bold text-[var(--tpl-primary-fg,#070a14)]',
      small ? 'size-8 rounded-lg text-base' : 'size-9 rounded-xl text-lg',
    )}>
      K
    </span>
  );
}

function ThemeButton({ theme, toggleTheme }) {
  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Changer de thème" title={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}>
      {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}

function AppearanceButton({ onAppearance }) {
  return (
    <Button variant="ghost" size="icon" onClick={onAppearance} aria-label="Apparence" title="Apparence : thème et modèle d'affichage">
      <Palette className="size-4" />
    </Button>
  );
}

/** Initiale du compte, dans une pastille. */
function Avatar({ user, small }) {
  return (
    <span className={cx(
      'grid shrink-0 place-items-center rounded-full bg-[var(--surface-3)] font-semibold text-[var(--text-1)]',
      small ? 'size-7 text-[0.75rem]' : 'size-8 text-[0.8rem]',
    )}>
      {(user?.displayName ?? user?.username ?? '?').slice(0, 1).toUpperCase()}
    </span>
  );
}

/** Diamants du compte, vers la boutique ; absent tant qu'elle n'est pas ouverte. */
function DiamondsLink({ className, onClick, label }) {
  const { data } = useEconomy();
  if (!data?.enabled) return null;
  return (
    <NavLink to="/boutique" onClick={onClick} className={className} title="Boutique" aria-label={`Boutique, ${count(data.diamonds)} diamants`}>
      <Gem className="size-4 shrink-0 text-accent" />
      <span className="tabular">{label ? `${label} · ` : ''}{count(data.diamonds)}</span>
    </NavLink>
  );
}

const DIAMONDS_PILL = 'tpl-hit flex h-9 items-center gap-1.5 rounded-xl px-2 text-[0.8rem] font-semibold hover:bg-[var(--surface-2)]';

/** Ordinateur : barre latérale complète, groupée. */
function Sidebar({ theme, toggleTheme, onAdd, onAppearance, stats }) {
  return (
    <aside className="tpl-sidebar" aria-label="Navigation principale">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <Logo />
        <div className="min-w-0">
          <div className="truncate font-display text-[0.98rem] font-semibold leading-tight">Kibôtos</div>
          <div className="truncate text-[0.72rem] text-faint">Le coffre de vos collections</div>
          <div className="truncate text-[0.68rem] tabular-nums text-faint">Version {VERSION}</div>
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
            <p className="px-3 pb-1 text-[0.66rem] font-semibold uppercase tracking-wider text-faint">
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

function AccountLink() {
  const { user } = useAuth();
  return (
    <NavLink
      to="/compte"
      className={({ isActive }) => cx(
        'flex min-w-0 items-center gap-2 rounded-xl px-1.5 py-1 transition-colors',
        isActive ? 'bg-[var(--tpl-selected-bg)]' : 'hover:bg-[var(--surface-2)]',
      )}
      title="Mon compte"
    >
      <Avatar user={user} />
      <span className="min-w-0">
        <span className="block truncate text-[0.82rem] font-semibold leading-tight">{user?.displayName}</span>
        <span className="block truncate text-[0.68rem] text-faint">{user?.roleLabel}</span>
      </span>
    </NavLink>
  );
}

/** Tablette : rail étroit — toutes les rubriques à un geste, sans feuille. */
function Rail({ theme, toggleTheme, onAdd, onAppearance }) {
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

/** Téléphone : en-tête compact. */
function PhoneHeader({ theme, toggleTheme, stats }) {
  return (
    <header className="tpl-header gap-2">
      <Logo small />
      <div className="min-w-0 flex-1">
        <CategorySwitcher variant="compact" />
      </div>
      {stats && (
        <div className="tabular hidden shrink-0 text-right text-[0.68rem] leading-tight text-faint min-[400px]:block">
          {count(stats.cards.owned)} cartes<br />{moneyShort(stats.value.ownedEur)}
        </div>
      )}
      <ThemeButton theme={theme} toggleTheme={toggleTheme} />
    </header>
  );
}

/*
 * Téléphone : quatre onglets, le bouton d'ajout au milieu, et tout le reste
 * dans une feuille groupée.
 */
function TabBar({ onAdd, more, onMore }) {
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

/** Feuille « Plus » : le reste de l'application, rangé par groupes. */
function MoreSheet({ open, onClose, theme, toggleTheme, onAppearance }) {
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
              <p className="px-1 pb-1.5 text-[0.66rem] font-semibold uppercase tracking-wider text-faint">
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
                    <span className="line-clamp-2 text-[0.7rem] leading-tight text-muted">{hint}</span>
                  </NavLink>
                ))}
              </div>
            </section>
          ))}
          <SheetAccount onClose={onClose} />
          <p className="px-1 text-center text-[0.7rem] tabular-nums text-faint">Kibôtos · version {VERSION}</p>
        </div>
      </div>
    </div>
  );
}

/** Feuille « Plus » : le compte, la boutique, la déconnexion. */
function SheetAccount({ onClose }) {
  const { user, logout } = useAuth();
  const tile = 'flex min-h-[3.25rem] items-center gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3 py-2.5 text-[0.86rem] font-semibold active:bg-[var(--surface-3)]';
  return (
    <section>
      <p className="px-1 pb-1.5 text-[0.66rem] font-semibold uppercase tracking-wider text-faint">Compte</p>
      <div className="grid grid-cols-2 gap-2">
        <NavLink to="/compte" onClick={onClose} className={tile}>
          <Avatar user={user} small />
          <span className="min-w-0 truncate">{user?.displayName}</span>
        </NavLink>
        <button type="button" onClick={logout} className={cx(tile, 'text-left')}>
          <LogOut className="size-[1.05rem]" /> Se déconnecter
        </button>
        <DiamondsLink className={tile} onClick={onClose} label="Boutique" />
      </div>
    </section>
  );
}
