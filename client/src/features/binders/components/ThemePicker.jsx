import { Check, Pipette, Sparkles } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';
import { autoThemeKey, BINDER_THEMES, themeByKey } from '../domain/binderThemes.js';
import { coverStyle } from '../domain/coverStyle.js';
import { freeCover, isFreeColor } from '../domain/freeCover.js';
import { CoverRings } from './cover/CoverRings.jsx';

/**
 * Choix d'une couverture : les couleurs, puis les matières. `value` = clé
 * choisie, une couleur libre relevée sur le vrai classeur (`#c0392b`), ou null
 * pour la couleur automatique (`autoKey`, propre à la série
 * ou au classeur).
 */
export function ThemePicker({ value, onChange, series, autoKey, label = 'Couverture du classeur' }) {
  const auto = themeByKey(autoKey ?? autoThemeKey(series));
  const groups = [
    { title: 'Couleurs', options: [{ key: null, label: 'Auto', theme: auto }, ...BINDER_THEMES.filter((t) => !t.matiere).map((t) => ({ key: t.key, label: t.label, theme: t }))] },
    { title: 'Matières', options: BINDER_THEMES.filter((t) => t.matiere).map((t) => ({ key: t.key, label: t.label, theme: t })) },
  ];

  return (
    <div role="radiogroup" aria-label={label} className="space-y-2.5">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1 text-[0.75rem] font-semibold uppercase tracking-wide text-faint">{g.title}</p>
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-9">
            {g.options.map((o) => {
              const active = (value ?? null) === o.key;
              return (
                <button
                  key={o.key ?? 'auto'}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange(o.key)}
                  title={o.key ? o.label : `Automatique — ${auto.label.toLowerCase()} pour ce classeur`}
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
                    <CoverRings theme={o.theme} small />
                    {active ? <Check className="relative size-4" /> : !o.key && <Sparkles className="relative size-3.5 opacity-90" />}
                  </span>
                  <span className={cx('w-full truncate text-center text-[0.75rem]', active ? 'font-semibold text-[var(--text-1)]' : 'text-[var(--text-2)]')}>
                    {o.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <OwnColor value={isFreeColor(value) ? value : null} onChange={onChange} />
    </div>
  );
}

/** La couleur exacte de la vraie couverture, quand aucune de la liste ne lui ressemble. */
function OwnColor({ value, onChange }) {
  return (
    <label className={cx(
      'relative flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-[0.78rem] font-medium',
      value ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-dashed border-[var(--line-strong)] text-[var(--text-2)] hover:bg-[var(--surface-2)]',
    )}
    >
      <span className="relative grid h-9 w-7 place-items-center overflow-hidden rounded-md ring-1 ring-black/20" style={value ? coverStyle(freeCover(value)) : undefined}>
        <Pipette className="size-3.5" />
      </span>
      {value ? `Ma couleur · ${value}` : 'La couleur exacte de mon classeur'}
      <input
        type="color"
        value={value ?? '#7a4a2a'}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        aria-label="La couleur exacte de mon classeur"
      />
    </label>
  );
}
