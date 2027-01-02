import { useState } from 'react';
import { Boxes, Download, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, plural } from '../../../shared/format/numbers.js';
import { useQueryState } from '../../../shared/hooks/useQueryState.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Pagination } from '../../../shared/ui/Pagination.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { CatalogCard } from '../components/CatalogCard.jsx';
import { CatalogFilters } from '../components/CatalogFilters.jsx';
import { useSeriesMutations } from '../seriesMutations.js';
import { useSeriesList } from '../seriesQueries.js';

/** Le catalogue : toutes les séries existantes, avec leurs cartes. */
export function SeriesList() {
  const toast = useToast();
  const [query, setQuery] = useQueryState({ page: 1, limit: 18, sort: 'tracked' });
  const [preview, setPreview] = useState(() => localStorage.getItem('seriesPreview') !== '0');
  const { data, isFetching } = useSeriesList({ ...query, withCards: preview ? 18 : undefined });
  const { trackSeries } = useSeriesMutations();

  const list = data?.data ?? [];

  const togglePreview = () => {
    localStorage.setItem('seriesPreview', preview ? '0' : '1');
    setPreview(!preview);
  };
  const track = (series, tracked) => trackSeries.mutateAsync({ seriesId: series._id, tracked }).then(
    () => toast.success(tracked ? `« ${series.name} » suivie` : `« ${series.name} » retirée du suivi`),
    (err) => toast.error(err.message),
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Catalogue des séries</h1>
          <p className="mt-1 text-[0.86rem] text-muted max-sm:hidden">
            Toutes les séries existantes, avec leurs cartes. Cherchez-en une, parcourez-la,
            et suivez celles que vous collectionnez.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button as={Link} to="/mes-series" variant="ghost" className="max-sm:hidden">
            <Layers className="size-4" /> Mes séries
          </Button>
          <Button as={Link} to="/import" variant="secondary">
            <Download className="size-4" /> Importer<span className="max-sm:hidden">une série</span>
          </Button>
        </div>
      </header>

      <CatalogFilters query={query} setQuery={setQuery} preview={preview} onTogglePreview={togglePreview} />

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
            {count(data.meta.total)} série{plural(data.meta.total)}
            {data.meta.pages > 1 && <span className="text-faint"> · page {data.meta.page} sur {data.meta.pages}</span>}
          </p>

          <div className={cx('grid gap-3 lg:grid-cols-2', isFetching && 'opacity-60')}>
            {list.map((s) => <CatalogCard key={s._id} series={s} onTrack={(tracked) => track(s, tracked)} />)}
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
