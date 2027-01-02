import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useQueryState } from '../../../shared/hooks/useQueryState.js';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { AddCardsModal } from '../../batches/components/AddCardsModal.jsx';
import { Binder } from '../../binders/components/Binder.jsx';
import { Board } from '../../board/components/Board.jsx';
import { CheckCardModal } from '../../collection/components/check/CheckCardModal.jsx';
import { CardDetail } from '../../collection/components/detail/CardDetail.jsx';
import { GoalPicker } from '../components/GoalPicker.jsx';
import { LevelTabs } from '../components/LevelTabs.jsx';
import { NewCardModal } from '../components/NewCardModal.jsx';
import { SeriesActions } from '../components/SeriesActions.jsx';
import { SeriesCards } from '../components/SeriesCards.jsx';
import { SeriesIdentity } from '../components/SeriesIdentity.jsx';
import { SeriesMeasures } from '../components/SeriesMeasures.jsx';
import { SeriesSettings } from '../components/SeriesSettings.jsx';
import { SeriesViewSwitch } from '../components/SeriesViewSwitch.jsx';
import { goalOf } from '../domain/goals.js';
import { seriesMeasures } from '../domain/seriesMeasures.js';
import { useSeriesMutations } from '../seriesMutations.js';
import { useSeries, useSeriesCounts } from '../seriesQueries.js';

/** Une série : son en-tête et ses mesures, puis ses cartes, son classeur ou son tableau de bord. */
export function SeriesDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [query, setQuery] = useQueryState({
    filter: 'all', sort: 'index', dir: 'asc', page: 1, limit: 48, level: 1, vue: 'grille',
  });
  const [detail, setDetail] = useState(null);
  /** La fenêtre ouverte : 'check', 'add', 'newCard' ou 'settings'. */
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  const level = Math.max(1, Number(query.level) || 1);
  const { data: series, isLoading } = useSeries(id);
  // L'objectif poursuivi vient du compte : la liste, les compteurs et le classeur le suivent.
  const goal = goalOf(series)?.key;
  const { data: counts } = useSeriesCounts(id, { level, goal });
  const { updateSeries } = useSeriesMutations();

  if (isLoading) return <div className="grid place-items-center py-24"><Spinner /></div>;
  if (!series) {
    return (
      <div className="py-20 text-center">
        <p className="text-muted">Série introuvable.</p>
        <Link to="/series" className="mt-3 inline-block text-aqua hover:underline">Retour aux séries</Link>
      </div>
    );
  }

  const measures = seriesMeasures(series, counts, level);
  const openCard = (card) => setDetail(card._id);
  const chooseGoal = (key) => updateSeries.mutateAsync({ seriesId: series._id, goal: key })
    .then(() => setQuery({ page: 1 }), (err) => toast.error(err.message));

  // Qui ouvre un classeur veut voir ses pages : la fiche de la série passe dessous.
  const binderFirst = query.vue === 'classeur';
  const views = (
    <SeriesViewSwitch
      view={query.vue ?? 'grille'}
      onView={(vue) => setQuery({ vue: vue === 'grille' ? undefined : vue })}
    />
  );

  return (
    <div className={cx('flex flex-col', binderFirst ? 'gap-3' : 'gap-5')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/mes-series" className="tpl-hit inline-flex min-h-9 w-fit items-center gap-1.5 text-[0.82rem] text-muted hover:text-[var(--text-1)]">
          <ArrowLeft className="size-4" /> Mes séries
        </Link>
        {binderFirst && views}
      </div>

      <header className={cx('surface overflow-hidden rounded-3xl', binderFirst && 'order-last mt-2')}>
        <div className="flex flex-col gap-4 p-4 sm:gap-5 sm:p-6 lg:flex-row lg:items-center">
          <SeriesIdentity series={series} level={level} measures={measures} />
          <SeriesActions
            series={series}
            onCheck={() => setDialog('check')}
            onAdd={() => setDialog('add')}
            onNewCard={() => setDialog('newCard')}
            onSettings={() => setDialog('settings')}
          />
        </div>

        <GoalPicker series={series} level={level} onChoose={chooseGoal} busy={updateSeries.isPending} />

        <LevelTabs
          series={series} level={level}
          onLevel={(n) => setQuery({ level: n === 1 ? undefined : n, page: 1 })}
          onSettings={() => setDialog('settings')}
        />

        {/* En vue classeur les mesures se replient : la place va aux pages. */}
        <SeriesMeasures measures={measures} level={level} hidden={query.vue === 'classeur'} />
      </header>

      {!binderFirst && views}

      {query.vue === 'tableau' ? (
        // Pas d'en-tête ici : la bannière de la série porte déjà la progression,
        // les exemplaires et la valeur — les répéter serait du bruit.
        <Board scope={{ seriesId: id }} showHeadline={false} showFigures={false} onOpenCard={openCard} />
      ) : query.vue === 'classeur' ? (
        <Binder series={series} level={level} onOpenCard={openCard} />
      ) : (
        <SeriesCards series={series} counts={counts} level={level} query={query} setQuery={setQuery} onOpen={openCard} />
      )}

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
      <AddCardsModal open={dialog === 'add'} onClose={close} seriesId={series._id} />
      <CheckCardModal
        open={dialog === 'check'} onClose={close}
        seriesId={series._id} seriesName={series.name} onOpenDetail={setDetail}
      />
      <SeriesSettings open={dialog === 'settings'} onClose={close} series={series} />
      <NewCardModal
        open={dialog === 'newCard'} onClose={close} seriesId={series._id}
        onCreated={(card) => toast.success(`${card.number} — ${card.name} ajoutée au catalogue de la série`)}
      />
    </div>
  );
}
