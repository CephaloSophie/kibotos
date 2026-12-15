import { useTemplate } from './TemplateProvider.jsx';

/**
 * Choix du modèle d'affichage : une vignette par modèle, coupée en deux —
 * thème sombre à gauche, thème clair à droite — pour juger d'un coup d'œil.
 *
 * Des boutons radio natifs : flèches du clavier et lecteurs d'écran
 * fonctionnent sans code.
 */
export function TemplatePicker({ className }) {
  const { id, templates, setTemplate } = useTemplate();

  return (
    <fieldset className={className}>
      <legend className="mb-2 text-[0.78rem] font-medium text-[var(--text-2)]">Modèle d'affichage</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {templates.map((t) => {
          const active = t.id === id;
          return (
            <label
              key={t.id}
              className={[
                'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
                'has-[:focus-visible]:[outline:2px_solid_var(--accent)] has-[:focus-visible]:[outline-offset:2px]',
                active
                  ? 'border-[var(--tpl-selected-border)] bg-[var(--tpl-selected-bg)]'
                  : 'border-[var(--line)] bg-[var(--surface-1)] hover:border-[var(--line-strong)]',
              ].join(' ')}
            >
              <input
                type="radio"
                name="template"
                value={t.id}
                checked={active}
                onChange={() => setTemplate(t.id)}
                className="sr-only"
              />
              <Swatch dark={t.preview} light={t.previewLight ?? t.preview} />
              <span className="min-w-0">
                <span className={[
                  'block text-[0.88rem] font-semibold',
                  active ? 'text-[var(--tpl-selected-fg)]' : 'text-[var(--text-1)]',
                ].join(' ')}>
                  {t.label}
                  {active && <span className="sr-only"> (choisi)</span>}
                </span>
                <span className="mt-0.5 block text-[0.75rem] leading-snug text-[var(--text-2)]">{t.description}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/* Les couleurs viennent de config.js (des données) : style en ligne. */
function Swatch({ dark, light }) {
  return (
    <span aria-hidden className="grid h-12 w-16 shrink-0 grid-cols-2 overflow-hidden rounded-lg border border-[var(--line)]">
      {[dark, light].map((p, i) => (
        <span key={i} className="flex flex-col justify-between p-1.5" style={{ background: p.background }}>
          <span className="block h-2 rounded-sm" style={{ background: p.surface }} />
          <span className="block h-1 w-3/4 rounded-full" style={{ background: p.text }} />
          <span className="block h-2 w-1/2 rounded-sm" style={{ background: p.accent }} />
        </span>
      ))}
    </span>
  );
}
