import { Check } from 'lucide-react';
import { Input } from '../../../shared/ui/Input.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { coverThemeKey } from '../domain/binderThemes.js';
import { COVER_FIELDS, COVER_LAYOUTS, COVER_TITLE_MAX, coverOf, DEFAULT_SHOW, defaultCoverTitle } from '../domain/covers.js';
import { BinderBook } from './BinderBook.jsx';
import { ThemePicker } from './ThemePicker.jsx';

/**
 * Réglage d'une couverture : couleur ou matière, mise en page, titre, et les
 * informations qu'elle affiche. `value` = { theme, layout, title, show } tel
 * qu'il sera enregistré (un champ absent garde son défaut).
 */
export function CoverEditor({ series, level, value, onChange, stats }) {
  const v = value ?? {};
  const set = (patch) => onChange({ ...v, ...patch });
  const autoKey = coverThemeKey({ ...series, covers: { ...(series?.covers ?? {}), [level]: { ...v, theme: undefined } }, theme: level === 1 ? null : series?.theme }, level);
  const preview = (layout) => {
    const base = coverOf({ ...series, covers: { ...(series?.covers ?? {}), [level]: { ...v, layout } }, theme: level === 1 ? v.theme ?? null : series?.theme }, level);
    return base;
  };
  const shown = new Set(v.show ?? DEFAULT_SHOW);
  const toggle = (key) => {
    const next = new Set(shown);
    if (next.has(key)) next.delete(key); else next.add(key);
    set({ show: COVER_FIELDS.map((f) => f.key).filter((k) => next.has(k)) });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3.5">
        <div className="w-28 shrink-0 sm:w-32">
          <BinderBook series={series} cover={preview(v.layout)} stats={stats} />
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <label className="block">
            <span className="mb-1 block text-[0.74rem] font-semibold text-[var(--text-2)]">Titre sur la couverture</span>
            <Input
              value={v.title ?? ''}
              onChange={(e) => set({ title: e.target.value })}
              placeholder={defaultCoverTitle(series, level) || 'Titre du classeur'}
              maxLength={COVER_TITLE_MAX}
            />
            <span className="mt-1 block text-[0.72rem] text-faint">Vide : le nom de ce classeur, sinon celui de la série.</span>
          </label>
          <div>
            <span className="mb-1 block text-[0.74rem] font-semibold text-[var(--text-2)]">Ce qu'elle affiche</span>
            <div className="flex flex-wrap gap-1.5">
              {COVER_FIELDS.map((f) => {
                const on = shown.has(f.key);
                return (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(f.key)}
                    className={cx(
                      'inline-flex min-h-8 items-center gap-1 rounded-lg border px-2 text-[0.74rem] font-medium transition-colors',
                      on ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-1)]' : 'border-[var(--line)] text-[var(--text-2)] hover:bg-[var(--surface-2)]',
                    )}
                  >
                    {on && <Check className="size-3.5" />} {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-[0.74rem] font-semibold text-[var(--text-2)]">Mise en page</span>
        <div role="radiogroup" aria-label="Mise en page de la couverture" className="grid grid-cols-4 gap-2">
          {COVER_LAYOUTS.map((l) => {
            const active = (v.layout ?? 'classique') === l.key;
            return (
              <button
                key={l.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => set({ layout: l.key })}
                title={l.hint}
                className={cx('min-w-0 rounded-xl p-1 transition-colors', active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-2)]')}
              >
                <span className={cx('block rounded-[0.9rem]', active && 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-1)]')}>
                  <BinderBook series={series} cover={preview(l.key)} stats={stats} compact />
                </span>
                <span className={cx('mt-1 block truncate text-center text-[0.72rem]', active ? 'font-semibold text-[var(--text-1)]' : 'text-[var(--text-2)]')}>
                  {l.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ThemePicker
        value={v.theme ?? null}
        onChange={(theme) => set({ theme })}
        series={series}
        autoKey={autoKey}
      />
    </div>
  );
}
