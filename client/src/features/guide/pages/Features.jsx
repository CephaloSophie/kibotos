import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { EXTRAS, SECTIONS } from '../domain/sections.js';

export function Features() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Fonctionnalités</h1>
        <p className="mt-1 max-w-3xl text-[0.88rem] text-muted">
          Tout ce que l'application sait faire. Chaque besoin exprimé figure ici : si une
          fonctionnalité manque à cette liste, elle n'existe pas encore.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        {SECTIONS.map(({ title, icon: Icon, to, items }) => (
          <section key={title} className="surface rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-volt-400/12 text-accent">
                <Icon className="size-[1.1rem]" />
              </span>
              <h2 className="min-w-0 flex-1 truncate font-display text-[1.05rem] font-semibold">{title}</h2>
              <Badge tone="neutral">{items.length}</Badge>
            </div>

            <ul className="space-y-2.5">
              {items.map(([label, detail]) => (
                <li key={label} className="flex gap-2.5">
                  <span className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-volt-400/70" />
                  <div className="min-w-0">
                    <p className="text-[0.86rem] font-medium leading-snug">{label}</p>
                    <p className="text-[0.8rem] leading-snug text-muted">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>

            {to && (
              <Link
                to={to}
                className={cx(
                  'mt-3 inline-flex min-h-7 pointer-coarse:min-h-10 items-center gap-1.5 text-[0.82rem] font-medium text-aqua',
                  'hover:underline',
                )}
              >
                Y aller <ArrowRight className="size-3.5" />
              </Link>
            )}
          </section>
        ))}
      </div>

      <section className="surface rounded-2xl p-4 sm:p-5">
        <h2 className="mb-3 font-display text-[1.05rem] font-semibold">Et aussi</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {EXTRAS.map(([Icon, label, detail]) => (
            <div key={label} className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 p-3">
              <Icon className="size-4 text-accent" />
              <p className="mt-1.5 text-[0.84rem] font-medium">{label}</p>
              <p className="text-[0.78rem] text-muted">{detail}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="text-center text-[0.8rem] text-muted">
        <a href="/licences" className="inline-flex min-h-7 items-center pointer-coarse:min-h-10 underline underline-offset-4 hover:text-[var(--text-1)]">Licences des logiciels et des polices</a>
      </p>
    </div>
  );
}
