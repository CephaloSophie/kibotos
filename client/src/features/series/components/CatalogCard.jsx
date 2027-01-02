import { BookOpen, Images } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, moneyShort } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { ProgressBar } from '../../../shared/ui/ProgressBar.jsx';
import { Switch } from '../../../shared/ui/Switch.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { nickname } from '../domain/levels.js';

/** Une série du catalogue : ce qu'elle contient d'abord, ce qu'on en possède en une mention. */
export function CatalogCard({ series, onTrack }) {
  const st = series.stats ?? {};

  return (
    <article
      className={cx(
        'surface group relative overflow-hidden rounded-2xl p-4 transition-all duration-300',
        'hover:-translate-y-0.5 hover:shadow-lift',
        series.tracked && 'ring-1 ring-volt-400/25',
      )}
    >
      <div className="flex items-start gap-3">
        <Link to={`/series/${series._id}`} className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="truncate font-display text-[1.05rem] font-semibold">{series.name}</h2>
            <span className="tabular rounded-md bg-[var(--surface-3)] px-1.5 py-px text-[0.72rem] font-semibold text-[var(--text-2)]">
              {series.setNumber}
            </span>
          </div>
          <p className="tabular mt-0.5 text-[0.76rem] text-faint">
            {count(series.totalCards)} cartes · {series.language}
            {(series.runs ?? 1) > 1 && <span className="text-accent"> · faite {series.runs} fois</span>}
          </p>
          {nickname(series, 1) && (
            <p className="truncate text-[0.76rem] text-accent">« {nickname(series, 1)} »</p>
          )}
        </Link>

        <Switch
          checked={!!series.tracked}
          onChange={onTrack}
          label="Suivre cette série"
        />
      </div>

      {/*
       * Ici on cherche une SÉRIE, pas ses propres cartes : on montre
       * donc d'abord ce que la série contient — ses visuels en vraies
       * couleurs, possédés ou non — et ce qu'on en a tient en une
       * ligne discrète.
       */}
      {(series.preview ?? []).length > 0 && (
        <Link
          to={`/series/${series._id}`}
          title={`Voir les ${count(series.totalCards)} cartes de ${series.name}`}
          className="mt-3 block"
        >
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 hide-scrollbar">
            {series.preview.map((c) => (
              <span
                key={c._id}
                title={`${c.number} — ${c.name}`}
                className="w-[3.25rem] shrink-0 overflow-hidden rounded-lg border border-[var(--line)] sm:w-16"
              >
                <CardVisual card={c} trueColor />
              </span>
            ))}
            {series.totalCards > series.preview.length && (
              <span className="card-ratio grid w-[3.25rem] shrink-0 place-items-center rounded-lg border border-dashed border-[var(--line-strong)] text-center text-[0.75rem] font-semibold text-[var(--text-3)] sm:w-16">
                +{count(series.totalCards - series.preview.length)}
              </span>
            )}
          </div>
        </Link>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button as={Link} to={`/series/${series._id}`} variant="secondary" size="sm">
          <Images className="size-3.5" /> Voir les {count(series.totalCards)} cartes
        </Button>
        <Button as={Link} to={`/series/${series._id}?vue=classeur`} variant="ghost" size="sm" title="Ouvrir comme un classeur">
          <BookOpen className="size-3.5" /> Classeur
        </Button>

        {/* Ce qu'on en possède : une mention, pas le sujet. */}
        <Link
          to={`/series/${series._id}`}
          className="tabular ml-auto flex min-h-7 pointer-coarse:min-h-10 shrink-0 items-center gap-2 whitespace-nowrap text-[0.74rem] text-muted hover:text-[var(--text-1)]"
          title={`${count(st.ownedDistinct ?? 0)} cartes différentes sur ${count(series.totalCards)} · ${count(st.ownedQty ?? 0)} exemplaires · ${moneyShort(st.valueEur)}`}
        >
          {(st.ownedDistinct ?? 0) > 0 ? (
            <>
              <ProgressBar
                value={st.completion ?? 0}
                tone={(st.completion ?? 0) >= 100 ? 'mint' : 'volt'}
                className="w-16"
              />
              <span>{count(st.ownedDistinct)} / {count(series.totalCards)} chez vous</span>
            </>
          ) : (
            <span className="text-faint">aucune carte chez vous</span>
          )}
        </Link>
      </div>
    </article>
  );
}
