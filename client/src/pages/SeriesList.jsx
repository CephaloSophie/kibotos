import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Boxes, Download, Images, Layers, Search, X } from 'lucide-react';
import { count, moneyShort, nickname } from '../api.js';
import { useCollectionMutations, useQueryState, useSeriesList } from '../hooks.js';
import {
  Button, Chip, EmptyState, Input, Pagination, ProgressBar, Select, Spinner, Switch, cx, useToast,
} from '../components/ui.jsx';
import { CardVisual } from '../components/CardTile.jsx';

const STATUS = [
  { key: '', label: 'Toutes' },
  { key: 'started', label: 'En cours' },
  { key: 'complete', label: 'Complètes' },
  { key: 'empty', label: 'Jamais ouvertes' },
];

const SORTS = [
  { key: 'tracked', label: 'Suivies d\'abord' },
  { key: 'name', label: 'Nom' },
  { key: 'set', label: 'Numéro de série' },
  { key: 'completion', label: 'Progression' },
  { key: 'value', label: 'Valeur possédée' },
  { key: 'owned', label: 'Exemplaires' },
  { key: 'release', label: 'Date de sortie' },
];

export default function SeriesList() {
  const toast = useToast();
  const [query, setQuery] = useQueryState({ page: 1, limit: 18, sort: 'tracked' });
  const [preview, setPreview] = useState(() => localStorage.getItem('seriesPreview') !== '0');
  const { data, isFetching } = useSeriesList({ ...query, withCards: preview ? 18 : undefined });
  const m = useCollectionMutations();

  const list = data?.data ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Catalogue des séries</h1>
          <p className="mt-1 text-[0.86rem] text-muted">
            Toutes les séries existantes, avec leurs cartes. Cherchez-en une, parcourez-la,
            et suivez celles que vous collectionnez.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button as={Link} to="/mes-series" variant="ghost">
            <Layers className="size-4" /> Mes séries
          </Button>
          <Button as={Link} to="/import" variant="secondary">
            <Download className="size-4" /> Importer une série
          </Button>
        </div>
      </header>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
            <Input
              defaultValue={query.q ?? ''}
              onChange={(e) => setQuery({ q: e.target.value || undefined, page: 1 })}
              placeholder="Nom, code ou numéro de série…"
              className="pl-9"
              aria-label="Rechercher une série"
            />
          </div>

          <Chip
            active={query.tracked === 'true'}
            onClick={() => setQuery({ tracked: query.tracked === 'true' ? undefined : 'true', page: 1 })}
          >
            Suivies seulement
          </Chip>

          <Chip
            active={preview}
            onClick={() => setPreview((v) => {
              localStorage.setItem('seriesPreview', v ? '0' : '1');
              return !v;
            })}
            title="Afficher un aperçu des cartes de chaque série"
          >
            <Images className="size-3.5" /> Aperçu des cartes
          </Chip>

          <Select
            value={query.sort ?? 'tracked'}
            onChange={(e) => setQuery({ sort: e.target.value, page: 1 })}
            className="w-auto min-w-44"
            aria-label="Trier les séries"
          >
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </Select>
        </div>

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 hide-scrollbar">
          {STATUS.map((s) => (
            <Chip
              key={s.key || 'all'}
              active={(query.status ?? '') === s.key}
              onClick={() => setQuery({ status: s.key || undefined, page: 1 })}
            >
              {s.label}
            </Chip>
          ))}
          {(query.q || query.tracked || query.status) && (
            <Chip onClick={() => setQuery({ q: undefined, tracked: undefined, status: undefined, page: 1 })}>
              <X className="size-3.5" /> Réinitialiser
            </Chip>
          )}
        </div>
      </div>

      {isFetching && !list.length ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : !list.length ? (
        <EmptyState
          icon={Boxes}
          title="Aucune série"
          action={<Button as={Link} to="/import" variant="primary"><Download className="size-4" /> Importer un JSON</Button>}
        >
          Importez une série au format JSON (visuels en ZIP ou en base64) pour commencer.
        </EmptyState>
      ) : (
        <>
          <p className="tabular text-[0.8rem] text-muted">
            {count(data.meta.total)} série{data.meta.total > 1 ? 's' : ''}
            {data.meta.pages > 1 && <span className="text-faint"> · page {data.meta.page} sur {data.meta.pages}</span>}
          </p>

          <div className={cx('grid gap-3 lg:grid-cols-2', isFetching && 'opacity-60')}>
            {list.map((s) => {
              const st = s.stats ?? {};
              return (
                <article
                  key={s._id}
                  className={cx(
                    'surface group relative overflow-hidden rounded-2xl p-4 transition-all duration-300',
                    'hover:-translate-y-0.5 hover:shadow-lift',
                    s.tracked && 'ring-1 ring-volt-400/25',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <Link to={`/series/${s._id}`} className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="truncate font-display text-[1.05rem] font-semibold">{s.name}</h2>
                        <span className="tabular rounded-md bg-[var(--surface-3)] px-1.5 py-px text-[0.7rem] font-semibold text-[var(--text-2)]">
                          {s.setNumber}
                        </span>
                      </div>
                      <p className="tabular mt-0.5 text-[0.76rem] text-faint">
                        {count(s.totalCards)} cartes · {s.language}
                        {(s.runs ?? 1) > 1 && <span className="text-accent"> · faite {s.runs} fois</span>}
                      </p>
                      {nickname(s, 1) && (
                        <p className="truncate text-[0.76rem] text-accent">« {nickname(s, 1)} »</p>
                      )}
                    </Link>

                    <Switch
                      checked={!!s.tracked}
                      onChange={(tracked) => m.trackSeries.mutateAsync({ seriesId: s._id, tracked })
                        .then(() => toast.success(tracked ? `« ${s.name} » suivie` : `« ${s.name} » retirée du suivi`), (err) => toast.error(err.message))}
                      label="Suivre cette série"
                    />
                  </div>

                  {/*
                   * Ici on cherche une SÉRIE, pas ses propres cartes : on montre
                   * donc d'abord ce que la série contient — ses visuels en vraies
                   * couleurs, possédés ou non — et ce qu'on en a tient en une
                   * ligne discrète.
                   */}
                  {(s.preview ?? []).length > 0 && (
                    <Link
                      to={`/series/${s._id}`}
                      title={`Voir les ${count(s.totalCards)} cartes de ${s.name}`}
                      className="mt-3 block"
                    >
                      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 hide-scrollbar">
                        {s.preview.map((c) => (
                          <span
                            key={c._id}
                            title={`${c.number} — ${c.name}`}
                            className="w-[3.25rem] shrink-0 overflow-hidden rounded-lg border border-[var(--line)] sm:w-16"
                          >
                            <CardVisual card={c} trueColor />
                          </span>
                        ))}
                        {s.totalCards > s.preview.length && (
                          <span className="card-ratio grid w-[3.25rem] shrink-0 place-items-center rounded-lg border border-dashed border-[var(--line-strong)] text-center text-[0.68rem] font-semibold text-[var(--text-3)] sm:w-16">
                            +{count(s.totalCards - s.preview.length)}
                          </span>
                        )}
                      </div>
                    </Link>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button as={Link} to={`/series/${s._id}`} variant="secondary" size="sm">
                      <Images className="size-3.5" /> Voir les {count(s.totalCards)} cartes
                    </Button>
                    <Button as={Link} to={`/series/${s._id}?vue=classeur`} variant="ghost" size="sm" title="Ouvrir comme un classeur">
                      <BookOpen className="size-3.5" /> Classeur
                    </Button>

                    {/* Ce qu'on en possède : une mention, pas le sujet. */}
                    <Link
                      to={`/series/${s._id}`}
                      className="tabular ml-auto flex shrink-0 items-center gap-2 whitespace-nowrap text-[0.74rem] text-muted hover:text-[var(--text-1)]"
                      title={`${count(st.ownedDistinct ?? 0)} cartes différentes sur ${count(s.totalCards)} · ${count(st.ownedQty ?? 0)} exemplaires · ${moneyShort(st.valueEur)}`}
                    >
                      {(st.ownedDistinct ?? 0) > 0 ? (
                        <>
                          <ProgressBar
                            value={st.completion ?? 0}
                            tone={(st.completion ?? 0) >= 100 ? 'mint' : 'volt'}
                            className="w-16"
                          />
                          <span>{count(st.ownedDistinct)} / {count(s.totalCards)} chez vous</span>
                        </>
                      ) : (
                        <span className="text-faint">aucune carte chez vous</span>
                      )}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            meta={data.meta}
            onPage={(page) => { setQuery({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="pt-2"
          />
        </>
      )}
    </div>
  );
}
