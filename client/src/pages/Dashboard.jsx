import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Boxes, Download, History, Layers, Star,
} from 'lucide-react';
import { count, dateLong, money } from '../api.js';
import { useFavorites, useQueryState, useStats, useTrackedSeries } from '../hooks.js';
import { Button, EmptyState, Select, Spinner, cx } from '../components/ui.jsx';
import { Board } from '../components/Board.jsx';
import { CardDetail } from '../components/CardDetail.jsx';

/**
 * Tableau de bord.
 *
 * Un seul écran, un sélecteur de périmètre : toute la collection, une série
 * précise, ou une liste de favoris. Le contenu est rendu par le même composant
 * dans les trois cas — mêmes mesures, mêmes mots, mêmes graphiques.
 */
export default function Dashboard() {
  const [query, setQuery] = useQueryState({});
  const { data: stats, isLoading } = useStats();
  const { data: trackedData } = useTrackedSeries();
  const { data: favoritesData } = useFavorites();
  const [detail, setDetail] = useState(null);

  const tracked = trackedData?.data ?? [];
  const favorites = favoritesData?.data ?? [];

  const scope = useMemo(() => {
    if (query.serie) return { seriesId: query.serie };
    if (query.liste) return { favorite: query.liste };
    return {};
  }, [query.serie, query.liste]);

  const current = query.serie ? `s:${query.serie}` : query.liste ? `f:${query.liste}` : '';

  if (isLoading) return <div className="grid place-items-center py-24"><Spinner /></div>;

  if (!stats || stats.series.total === 0) {
    return (
      <EmptyState
        icon={Boxes}
        title="Votre collection est vide"
        action={<Button as={Link} to="/import" variant="primary"><Download className="size-4" /> Importer une série</Button>}
      >
        Importez une série au format JSON (visuels dans un ZIP ou en base64), suivez-la,
        puis ajoutez vos cartes par leur référence — par exemple 51/103.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">
            Tableau de <span className="grad-text">bord</span>
          </h1>
          <p className="mt-1 text-[0.86rem] text-muted">
            {count(stats.series.tracked)} série{stats.series.tracked > 1 ? 's' : ''} suivie{stats.series.tracked > 1 ? 's' : ''} sur{' '}
            {count(stats.series.total)} importée{stats.series.total > 1 ? 's' : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="w-auto min-w-[13rem]"
            value={current}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) setQuery({ serie: undefined, liste: undefined });
              else if (v.startsWith('s:')) setQuery({ serie: v.slice(2), liste: undefined });
              else setQuery({ liste: v.slice(2), serie: undefined });
            }}
          >
            <option value="">Toute la collection</option>
            {tracked.length ? (
              <optgroup label="Mes séries">
                {tracked.map((s) => <option key={s._id} value={`s:${s._id}`}>{s.name}</option>)}
              </optgroup>
            ) : null}
            {favorites.length ? (
              <optgroup label="Mes listes de favoris">
                {favorites.map((f) => <option key={f._id} value={`f:${f._id}`}>{f.name}</option>)}
              </optgroup>
            ) : null}
          </Select>

          <Button as={Link} to="/collection" variant="secondary">
            Mes cartes <ArrowRight className="size-4" />
          </Button>
        </div>
      </header>

      {/* Raccourcis de périmètre, visibles d'un coup d'œil. */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <ScopeChip active={!query.serie && !query.liste}
          onClick={() => setQuery({ serie: undefined, liste: undefined })} icon={Boxes}>
          Toute la collection
        </ScopeChip>
        {tracked.slice(0, 8).map((s) => (
          <ScopeChip key={s._id} active={query.serie === s._id}
            onClick={() => setQuery({ serie: s._id, liste: undefined })} icon={Layers}>
            {s.name}
          </ScopeChip>
        ))}
        {favorites.slice(0, 6).map((f) => (
          <ScopeChip key={f._id} active={query.liste === f._id}
            onClick={() => setQuery({ liste: f._id, serie: undefined })} icon={Star}>
            {f.emoji ? `${f.emoji} ` : ''}{f.name}
          </ScopeChip>
        ))}
      </div>

      <Board scope={scope} onOpenCard={(c) => setDetail(c._id)} />

      {!query.serie && !query.liste && (stats.lastBatches ?? []).length ? (
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Derniers ajouts</h2>
            <Button as={Link} to="/historique" variant="ghost" size="sm">
              Historique <ArrowRight className="size-3.5" />
            </Button>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {stats.lastBatches.map((b) => (
              <li key={b._id}>
                <Link
                  to={`/historique?lot=${b._id}`}
                  className={cx(
                    'block rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 p-3',
                    'transition-colors hover:border-volt-400/40',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.8rem] font-medium">
                      {b.totals.lines} carte{b.totals.lines > 1 ? 's' : ''}
                    </span>
                    <span className="tabular text-[0.78rem] font-semibold text-accent">
                      {money(b.totals.valueEur)}
                    </span>
                  </div>
                  <div className="tabular mt-1 text-[0.72rem] text-faint">{dateLong(b.createdAt)}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {b.lines.slice(0, 4).map((l) => (
                      <span key={l._id} className="tabular rounded-md bg-[var(--surface-3)] px-1.5 py-px text-[0.68rem] text-[var(--text-2)]">
                        {l.card.number}
                      </span>
                    ))}
                    {b.lines.length > 4 && (
                      <span className="text-[0.68rem] text-faint">+{b.lines.length - 4}</span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {(stats.lastBatches ?? []).length === 0 && !query.serie && !query.liste ? (
        <section className="card flex flex-col items-center gap-3 p-6 text-center">
          <History className="size-6 text-[var(--text-3)]" />
          <p className="text-[0.85rem] text-muted">Aucun lot enregistré pour le moment.</p>
        </section>
      ) : null}

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
    </div>
  );
}

function ScopeChip({ active, onClick, icon: Icon, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.8rem] transition-colors',
        active
          ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--text-1)]'
          : 'border-[var(--line)] text-muted hover:border-[var(--line-strong)]',
      )}
    >
      <Icon className="size-3.5" />
      <span className="max-w-[12rem] truncate">{children}</span>
    </button>
  );
}
