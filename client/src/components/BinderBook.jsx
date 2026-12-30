import { Check, Layers, Sparkles } from 'lucide-react';
import {
  BINDER_THEMES, COVER_FIELDS, COVER_GRAIN, COVER_LAYOUTS, COVER_TITLE_MAX, DEFAULT_SHOW,
  autoThemeKey, coverOf, coverThemeKey, defaultCoverTitle, labelWindow, themeByKey,
} from '../binderThemes.js';
import { count, moneyShort } from '../api.js';
import { Input, cx } from './ui.jsx';

/*
 * Un classeur vu de face : couverture à la couleur ou à la matière choisie,
 * dos à anneaux sur la gauche, titre et informations selon sa mise en page.
 * C'est la forme sous laquelle « Mes séries » se range sur l'étagère : un
 * classeur par série, ou un par niveau une fois dépliée.
 */

/** Le fond : grain du carton, matière éventuelle, puis le dégradé. */
export function coverStyle(theme) {
  const layers = [COVER_GRAIN, theme.texture, `linear-gradient(150deg, ${theme.from}, ${theme.to})`].filter(Boolean);
  return { background: layers.join(', '), color: theme.ink };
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

function Gauge({ theme, share, className }) {
  return (
    <div className={cx('h-1.5 overflow-hidden rounded-full', className)} style={{ background: theme.light ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.28)' }}>
      <div className="h-full rounded-full" style={{ width: `${share * 100}%`, background: theme.accent }} />
    </div>
  );
}

/** Jauge en anneau de la mise en page « centrée ». */
function Ring({ theme, share, children }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto aspect-square w-[62%]">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="7" stroke={theme.light ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.3)'} />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="7" strokeLinecap="round" stroke={theme.accent} strokeDasharray={`${share * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/**
 * Couverture complète.
 * - `level` : le classeur n de la série (sa couleur, sa mise en page, son titre) ;
 * - `cover` : une couverture déjà résolue, pour l'aperçu d'un réglage en cours ;
 * - `theme` : force la seule couleur (aperçu d'une série en création) ;
 * - `stats` = { owned, total, runs, level, valueEur }, tout facultatif. Avec
 *   `stats.level`, la couverture dit « Classeur 2 sur 3 » ; sans, « ×3 ».
 */
export function BinderBook({ series, level = 1, cover: given, theme: forced, stats, className, compact = false }) {
  const resolved = given ?? coverOf(series, level);
  const theme = forced ?? resolved.theme;
  const { layout, show } = resolved;
  const title = resolved.title || series?.name || 'Nouvelle série';
  // « Anniversaire » dépassait de la fenêtre d'étiquette : un mot aussi long s'écrit un peu plus petit.
  const longWord = title.split(/\s+/).some((w) => w.length > 11);
  const owned = stats?.owned ?? 0;
  const total = stats?.total ?? 0;
  const share = total ? Math.min(1, owned / total) : 0;
  const done = total > 0 && owned >= total;
  const hasStats = !!stats && total > 0;
  const runs = stats?.runs ?? 1;

  const percent = done ? 'Complète' : `${Math.floor(share * 100)} %`;
  // Le nom officiel ne s'ajoute que s'il ne fait pas déjà le titre.
  const officialName = show.has('serie') && series?.name && series.name !== title ? series.name : null;
  const runBadge = !show.has('fois') ? null
    : stats?.level && Math.max(runs, stats.level) > 1 ? { text: `${stats.level}/${Math.max(runs, stats.level)}`, hint: `Classeur ${stats.level} sur ${Math.max(runs, stats.level)}` }
      : runs > 1 ? { text: `×${runs}`, hint: `Vous faites cette série ${runs} fois` } : null;
  const value = show.has('valeur') && stats?.valueEur != null ? moneyShort(stats.valueEur) : null;

  const code = show.has('code') && series?.setNumber ? (
    <span className="tabular text-[0.68rem] font-bold uppercase tracking-[0.08em]" style={{ color: theme.accent }}>
      {series.setNumber}
    </span>
  ) : <span />;
  const badge = runBadge && (
    <span
      className="tabular inline-flex items-center gap-0.5 rounded-md px-1 py-px text-[0.64rem] font-semibold"
      style={{ background: labelWindow(theme), color: theme.ink }}
      title={runBadge.hint}
    >
      <Layers className="size-2.5" /> {runBadge.text}
    </span>
  );
  const figures = hasStats && (show.has('cartes') || show.has('pourcentage')) && (
    <p className="tabular flex items-center justify-between gap-1 text-[0.68rem] font-semibold">
      <span>{show.has('cartes') ? `${count(owned)} / ${count(total)}` : ''}</span>
      <span>{show.has('pourcentage') ? percent : ''}</span>
    </p>
  );
  const valueLine = value && <p className="tabular text-[0.66rem] font-semibold opacity-95">{value}</p>;

  let body;
  if (layout === 'bandeau') {
    body = (
      <>
        <div className="flex items-start justify-between gap-1.5">{code}{badge}</div>
        <div
          className={cx('-mr-3.5 my-auto', compact ? '-ml-2.5 px-2.5 py-1.5' : '-ml-3.5 px-3.5 py-2.5')}
          style={{ background: labelWindow(theme), boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -1px 0 rgba(255,255,255,0.14)' }}
        >
          <p className={cx('line-clamp-2 font-display font-bold uppercase leading-tight tracking-[0.04em]', compact ? 'text-[0.72rem]' : 'text-[0.9rem]')}>
            {title}
          </p>
          {officialName && !compact && <p className="mt-0.5 truncate text-[0.68rem] font-medium">{officialName}</p>}
        </div>
        {hasStats && (show.has('pourcentage') || show.has('cartes')) && (
          <div>
            <Gauge theme={theme} share={share} />
            <div className="mt-1">{figures}</div>
          </div>
        )}
        {valueLine}
      </>
    );
  } else if (layout === 'tranche') {
    body = (
      <div className="flex min-h-0 flex-1 gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          {code}
          {badge && <div className="mt-1">{badge}</div>}
          <div className="mt-auto space-y-1">
            {hasStats && show.has('pourcentage') && (
              <p className={cx('tabular font-display font-bold leading-none', compact ? 'text-[1rem]' : 'text-[1.4rem]')}>
                {done ? '100 %' : `${Math.floor(share * 100)} %`}
              </p>
            )}
            {hasStats && show.has('cartes') && <p className="tabular text-[0.66rem] font-semibold">{count(owned)} / {count(total)}</p>}
            {valueLine}
            {hasStats && <Gauge theme={theme} share={share} />}
          </div>
        </div>
        {/* Le titre debout, comme sur le dos d'un vrai classeur. */}
        <div
          className={cx('flex shrink-0 items-center justify-center rounded-md', compact ? 'w-6 px-0.5' : 'w-9 px-1')}
          style={{ background: labelWindow(theme), boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)' }}
        >
          <p
            className={cx('line-clamp-2 max-h-full rotate-180 font-display font-bold leading-tight [writing-mode:vertical-rl]', compact ? 'text-[0.66rem]' : 'text-[0.86rem]')}
          >
            {title}
          </p>
        </div>
      </div>
    );
  } else if (layout === 'centre') {
    body = (
      <>
        <div className="flex items-start justify-between gap-1.5">{code}{badge}</div>
        <div className="my-auto">
          {hasStats && show.has('pourcentage') ? (
            <Ring theme={theme} share={share}>
              <span className={cx('tabular font-display font-bold leading-none', compact ? 'text-[0.9rem]' : 'text-[1.25rem]')}>
                {done ? '100' : Math.floor(share * 100)}<span className="text-[0.6em]"> %</span>
              </span>
            </Ring>
          ) : null}
          <p className={cx('mt-1.5 line-clamp-2 text-center font-display font-semibold leading-tight', compact ? 'text-[0.72rem]' : 'text-[0.9rem]')}>
            {title}
          </p>
          {officialName && !compact && <p className="mt-0.5 truncate text-center text-[0.66rem]">{officialName}</p>}
        </div>
        <div className="space-y-0.5 text-center">
          {hasStats && show.has('cartes') && <p className="tabular text-[0.66rem] font-semibold">{count(owned)} / {count(total)} cartes</p>}
          {valueLine}
        </div>
      </>
    );
  } else {
    body = (
      <>
        <div className="flex items-start justify-between gap-1.5">{code}{badge}</div>
        {/* L'étiquette glissée dans la fenêtre de la couverture. */}
        <div
          className={cx('mt-auto rounded-lg', compact ? 'px-2 py-1.5' : 'px-2.5 py-2')}
          style={{ background: labelWindow(theme), boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)' }}
        >
          <p className={cx('line-clamp-2 font-display font-semibold leading-tight', compact ? 'text-[0.78rem]' : longWord ? 'text-[0.84rem]' : 'text-[0.95rem]')}>
            {title}
          </p>
          {officialName && !compact && <p className="mt-0.5 truncate text-[0.7rem]">{officialName}</p>}
        </div>
        {hasStats && (show.has('pourcentage') || show.has('cartes')) && (
          <div className="mt-2.5">
            <Gauge theme={theme} share={share} />
            <div className="mt-1">{figures}</div>
          </div>
        )}
        {valueLine && <div className="mt-1">{valueLine}</div>}
      </>
    );
  }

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
        {body}
      </div>
    </div>
  );
}

/**
 * Choix d'une couverture : les couleurs, puis les matières. `value` = clé
 * choisie, ou null pour la couleur automatique (`autoKey`, propre à la série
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
          <p className="mb-1 text-[0.68rem] font-semibold uppercase tracking-wide text-faint">{g.title}</p>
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
                    <Rings theme={o.theme} small />
                    {active ? <Check className="relative size-4" /> : !o.key && <Sparkles className="relative size-3.5 opacity-90" />}
                  </span>
                  <span className={cx('w-full truncate text-center text-[0.66rem]', active ? 'font-semibold text-[var(--text-1)]' : 'text-[var(--text-2)]')}>
                    {o.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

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
            <span className="mt-1 block text-[0.7rem] text-faint">Vide : le nom de ce classeur, sinon celui de la série.</span>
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
                <span className={cx('mt-1 block truncate text-center text-[0.7rem]', active ? 'font-semibold text-[var(--text-1)]' : 'text-[var(--text-2)]')}>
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
