import { Check, Layers, Sparkles } from 'lucide-react';
import { BINDER_THEMES, autoThemeKey, binderTheme, themeByKey } from '../binderThemes.js';
import { count } from '../api.js';
import { cx } from './ui.jsx';

/*
 * Un classeur vu de face : couverture aux couleurs choisies, dos à anneaux
 * sur la gauche, étiquette avec le nom. C'est la forme sous laquelle « Mes
 * séries » se range sur l'étagère.
 */

/** Grain discret du carton, commun à toutes les couvertures. */
const GRAIN = 'repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 7px)';

export function coverStyle(theme) {
  return {
    backgroundImage: `${GRAIN}, linear-gradient(150deg, ${theme.from}, ${theme.to})`,
    color: theme.ink,
  };
}

/** Les anneaux de la reliure, sur le dos. */
function Rings({ theme, small }) {
  return (
    <span
      aria-hidden
      className={cx('absolute inset-y-0 left-0 flex flex-col items-center justify-evenly', small ? 'w-[18%]' : 'w-[13%]')}
      style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.34), rgba(0,0,0,0.12) 70%, rgba(255,255,255,0.08))' }}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cx('rounded-full', small ? 'size-1' : 'size-2')}
          style={{
            background: 'radial-gradient(circle at 35% 30%, #f4f4f4, #9aa0a6 55%, #4b4f55)',
            boxShadow: `0 0 0 1px ${theme.to}`,
          }}
        />
      ))}
    </span>
  );
}

/**
 * Couverture complète. `stats` = { owned, total, runs } ; tout est facultatif,
 * pour servir aussi d'aperçu pendant le choix d'une couleur.
 */
export function BinderBook({ series, theme: forced, stats, className, compact = false }) {
  const theme = forced ?? binderTheme(series);
  const owned = stats?.owned ?? 0;
  const total = stats?.total ?? 0;
  const share = total ? Math.min(1, owned / total) : 0;
  const done = total > 0 && owned >= total;

  return (
    <div
      className={cx(
        'relative isolate flex aspect-[3/4] w-full flex-col overflow-hidden rounded-[0.9rem] text-left',
        'shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_10px_24px_-12px_rgba(0,0,0,0.65)]',
        className,
      )}
      style={coverStyle(theme)}
    >
      <Rings theme={theme} />

      {/* Lumière sur la tranche droite : la couverture a de l'épaisseur. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-2"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.10))' }}
      />

      <div className={cx('relative ml-[13%] flex min-h-0 flex-1 flex-col', compact ? 'p-2.5' : 'p-3.5')}>
        <div className="flex items-start justify-between gap-1.5">
          <span className="tabular text-[0.68rem] font-bold uppercase tracking-[0.08em]" style={{ color: theme.accent }}>
            {series?.setNumber ?? ''}
          </span>
          {stats?.runs > 1 && (
            <span
              className="tabular inline-flex items-center gap-0.5 rounded-md px-1 py-px text-[0.64rem] font-semibold"
              style={{ background: 'rgba(0,0,0,0.22)', color: theme.ink }}
              title={`Vous faites cette série ${stats.runs} fois`}
            >
              <Layers className="size-2.5" /> ×{stats.runs}
            </span>
          )}
        </div>

        {/* L'étiquette glissée dans la fenêtre de la couverture. */}
        <div
          className={cx('mt-auto rounded-lg', compact ? 'px-2 py-1.5' : 'px-2.5 py-2')}
          style={{ background: 'rgba(0,0,0,0.20)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)' }}
        >
          <p className={cx('line-clamp-2 font-display font-semibold leading-tight', compact ? 'text-[0.78rem]' : 'text-[0.95rem]')}>
            {series?.name || 'Nouvelle série'}
          </p>
          {series?.alias && !compact && (
            <p className="mt-0.5 truncate text-[0.72rem] italic">« {series.alias} »</p>
          )}
        </div>

        {stats && total > 0 && (
          <div className="mt-2.5">
            <div className="h-1.5 overflow-hidden rounded-full" style={{ background: 'rgba(0,0,0,0.28)' }}>
              <div className="h-full rounded-full" style={{ width: `${share * 100}%`, background: theme.accent }} />
            </div>
            <p className="tabular mt-1 flex items-center justify-between text-[0.68rem] font-semibold">
              <span>{count(owned)} / {count(total)}</span>
              <span>{done ? 'Complète' : `${Math.floor(share * 100)} %`}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Choix de la couleur du catalogue. `value` = clé choisie, ou null pour la
 * couleur automatique (stable, propre à chaque série).
 */
export function ThemePicker({ value, onChange, series }) {
  const auto = themeByKey(autoThemeKey(series));
  const options = [{ key: null, label: 'Auto', theme: auto }, ...BINDER_THEMES.map((t) => ({ key: t.key, label: t.label, theme: t }))];

  return (
    <div role="radiogroup" aria-label="Couleur du catalogue" className="grid grid-cols-4 gap-2 sm:grid-cols-7">
      {options.map((o) => {
        const active = (value ?? null) === o.key;
        return (
          <button
            key={o.key ?? 'auto'}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.key)}
            title={o.key ? o.label : `Automatique — ${auto.label.toLowerCase()} pour cette série`}
            className={cx(
              'group flex min-w-0 flex-col items-center gap-1 rounded-xl p-1 transition-colors',
              active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-2)]',
            )}
          >
            <span
              className={cx(
                'relative grid h-12 w-9 place-items-center overflow-hidden rounded-md',
                active ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-1)]' : 'ring-1 ring-black/20',
              )}
              style={coverStyle(o.theme)}
            >
              <Rings theme={o.theme} small />
              {active ? <Check className="relative size-4" /> : !o.key && <Sparkles className="relative size-3.5 opacity-90" />}
            </span>
            <span className={cx('w-full truncate text-center text-[0.68rem]', active ? 'font-semibold text-[var(--text-1)]' : 'text-[var(--text-2)]')}>
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
