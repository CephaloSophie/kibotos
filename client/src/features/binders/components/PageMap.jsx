import { BadgeCheck, Circle, CircleDashed } from 'lucide-react';
import { count, plural } from '../../../shared/format/numbers.js';
import { cx } from '../../../shared/ui/cx.js';

/** « Page 3 — 9 / 9 pochettes garnies · 2 tirages à trouver ». */
function pageTitle({ page, owned, incomplete = 0, slots, status }) {
  const state = { complete: ' · complète', empty: ' · vide', partial: '' }[status];
  const printings = incomplete ? ` · ${incomplete} carte${plural(incomplete)} sans tous ses tirages` : '';
  return `Page ${page} — ${owned} / ${slots} pochettes garnies${state}${printings}`;
}

/**
 * Toutes les pages du classeur d'un coup d'œil.
 *
 * Chaque case porte son numéro et une jauge de remplissage : la longueur dit
 * combien de pochettes sont garnies, la marque dit « complète » — rien ne se
 * lit à la seule couleur. Un clic mène à la page.
 */
export function PageMap({ map, stats, current, markComplete, onGo, compact }) {
  if (!map?.length) return null;

  return (
    <section aria-label="Pages du classeur" className={cx(compact && 'surface rounded-2xl px-3.5 py-3')}>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.78rem]">
        <span className="font-semibold">{count(map.length)} page{plural(map.length)}</span>
        <PageCount icon={BadgeCheck} tone="text-mint" value={stats?.complete} label={['complète', 'complètes']} />
        <PageCount icon={CircleDashed} tone="text-accent" value={stats?.partial} label={['incomplète', 'incomplètes']} />
        <PageCount icon={Circle} tone="text-faint" value={stats?.empty} label={['vide', 'vides']} />
      </div>

      <div
        className={cx(
          'flex flex-wrap gap-1.5 overflow-y-auto',
          compact ? 'max-h-24' : 'max-h-56',
        )}
      >
        {map.map((pg) => {
          const here = current.includes(pg.page);
          const share = pg.slots ? pg.owned / pg.slots : 0;
          const done = pg.status === 'complete';
          return (
            <button
              key={pg.page}
              type="button"
              onClick={() => onGo(pg.page)}
              aria-current={here ? 'page' : undefined}
              title={pageTitle(pg)}
              className={cx(
                'relative flex flex-col items-center justify-center overflow-hidden rounded-lg border transition-colors',
                compact ? 'h-10 w-9' : 'h-12 w-11',
                here
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-1)]'
                  : pg.owned === 0
                    ? 'border-dashed border-[var(--line-strong)] text-[var(--text-3)] hover:text-[var(--text-1)]'
                    : 'border-[var(--line)] bg-[var(--surface-2)] text-[var(--text-2)] hover:text-[var(--text-1)]',
              )}
            >
              <span className="tabular text-[0.74rem] font-semibold leading-none">{pg.page}</span>
              {markComplete && done && <BadgeCheck className="mt-0.5 size-3 text-mint" aria-hidden />}
              <span className="absolute inset-x-1 bottom-1 h-[3px] overflow-hidden rounded-full bg-[var(--viz-track)]">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${share * 100}%`, background: done ? 'var(--c-mint)' : 'var(--viz-3)' }}
                />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PageCount({ icon: Icon, tone, value, label }) {
  return (
    <span className="tabular inline-flex items-center gap-1 text-muted">
      <Icon className={cx('size-3.5', tone)} aria-hidden />
      <span className="font-semibold text-[var(--text-1)]">{count(value ?? 0)}</span> {(value ?? 0) > 1 ? label[1] : label[0]}
    </span>
  );
}
