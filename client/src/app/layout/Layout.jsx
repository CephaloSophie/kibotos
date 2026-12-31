import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { AddCardsModal } from '../../features/batches/components/AddCardsModal.jsx';
import { useStats } from '../../features/board/boardQueries.js';
import { useDailyDiamonds } from '../../features/economy/economyQueries.js';
import { count, plural } from '../../shared/format/numbers.js';
import { useTheme } from '../../shared/hooks/useTheme.js';
import { Modal } from '../../shared/ui/Modal.jsx';
import { useToast } from '../../shared/ui/ToastProvider.jsx';
import { cx } from '../../shared/ui/cx.js';
import { RouteTransition } from '../../templates/RouteTransition.jsx';
import { TemplatePicker } from '../../templates/TemplatePicker.jsx';
import { useTemplate } from '../../templates/TemplateProvider.jsx';
import { MoreSheet } from './MoreSheet.jsx';
import { PhoneHeader } from './PhoneHeader.jsx';
import { Rail } from './Rail.jsx';
import { Sidebar } from './Sidebar.jsx';
import { TabBar } from './TabBar.jsx';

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
  useDailyDiamonds((n) => toast.success(`+${count(n)} diamant${plural(n)} pour votre connexion du jour`));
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
