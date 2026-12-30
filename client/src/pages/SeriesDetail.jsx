import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, BadgeEuro, BookOpen, CircleSlash, Copy, Download, Layers, LayoutDashboard,
  LayoutGrid, Pencil, Plus, Scan, Sparkles, SquareStack, Trash2,
} from 'lucide-react';
import {
  api, count, dateShort, levelName, levelsAvailable, money, moneyShort, nickname,
} from '../api.js';
import {
  useCollectionMutations, useFavorites, useQueryState, useSeries, useSeriesCards,
  useSeriesCounts, useTags,
} from '../hooks.js';
import { Badge, Button, ProgressRing, Spinner, Switch, cx, useToast } from '../components/ui.jsx';
import { FilterBar } from '../components/FilterBar.jsx';
import { CardGrid } from '../components/CardGrid.jsx';
import { CardDetail } from '../components/CardDetail.jsx';
import { AddCardsModal } from '../components/AddCardsModal.jsx';
import { CheckCardModal } from '../components/CheckCardModal.jsx';
import { Binder } from '../components/Binder.jsx';
import { Board } from '../components/Board.jsx';
import { GoalPicker } from '../components/GoalPicker.jsx';
import { SeriesSettings } from '../components/SeriesSettings.jsx';
import { NewCardModal } from '../components/NewCardModal.jsx';
import { goalOf, progressOf } from '../goals.js';

export default function SeriesDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [query, setQuery] = useQueryState({
    filter: 'all', sort: 'index', dir: 'asc', page: 1, limit: 48, level: 1, vue: 'grille',
  });
  const [detail, setDetail] = useState(null);
  const [adding, setAdding] = useState(false);
  const [checking, setChecking] = useState(false);
  const [settings, setSettings] = useState(false);
  const [newCard, setNewCard] = useState(false);
  const [density, setDensity] = useState(() => localStorage.getItem('density') ?? 'confort');

  const level = Math.max(1, Number(query.level) || 1);
  const binderView = query.vue === 'classeur';
  const boardView = query.vue === 'tableau';

  const { data: series, isLoading: loadingSeries } = useSeries(id);
  // L'objectif poursuivi vient du compte : la liste, les compteurs et le classeur le suivent.
  const goal = goalOf(series);
  const { data: counts } = useSeriesCounts(id, { level, goal: goal?.key });
  const { data: cards, isFetching } = useSeriesCards(id, { ...query, goal: goal?.key });
  const { data: favData } = useFavorites();
  const { data: tagData } = useTags();
  const m = useCollectionMutations();

  if (loadingSeries) return <div className="grid place-items-center py-24"><Spinner /></div>;
  if (!series) {
    return (
      <div className="py-20 text-center">
        <p className="text-muted">Série introuvable.</p>
        <Link to="/series" className="mt-3 inline-block text-aqua hover:underline">Retour aux séries</Link>
      </div>
    );
  }

  const st = series.stats ?? {};
  const lvl = progressOf(series, level);
  const runs = Math.max(1, series.runs ?? 1);
  const available = levelsAvailable(series);
  const levelLabel = (series.runLabels ?? {})[level] ?? (series.runLabels ?? {})[String(level)] ?? null;
  const total = goal ? goal.cards : series.totalCards ?? counts?.all ?? 0;

  /* Les mesures suivent le niveau regardé : au niveau 2, « garnies » compte
     les cartes détenues au moins deux fois. */
  const owned = counts?.owned ?? lvl.owned;
  // Avec un objectif, ce qui manque se compte en exemplaires à trouver : la reverse d'une carte détenue en est un.
  const missing = goal ? lvl.missing : counts?.missing ?? lvl.missing;
  const copies = counts?.copies ?? st.ownedQty ?? 0;
  const singles = counts?.singles ?? st.singles ?? 0;
  const duplicatedCopies = counts?.duplicatedCopies ?? st.duplicatedCopies ?? 0;
  const duplicatedCards = counts?.duplicates ?? st.duplicatedCards ?? 0;
  const completion = goal ? lvl.completion : total ? Math.round((owned / total) * 1000) / 10 : 0;

  const chooseGoal = async (key) => {
    try {
      await m.updateSeries.mutateAsync({ seriesId: series._id, goal: key });
      setQuery({ page: 1 });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const setDensityAndStore = (d) => { setDensity(d); localStorage.setItem('density', d); };

  const increment = async (card) => {
    await m.increment.mutateAsync({ cardId: card._id, delta: 1 });
    toast.success(`${card.number} — ${card.name} ×${(card.quantity ?? 0) + 1}`);
  };
  const decrement = async (card) => {
    const next = Math.max(0, (card.quantity ?? 0) - 1);
    await m.increment.mutateAsync({ cardId: card._id, delta: -1 });
    toast.info(next ? `${card.number} ×${next}` : `${card.number} retirée de la collection`);
  };

  return (
    <div className="space-y-5">
      <Link to="/mes-series" className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted hover:text-[var(--text-1)]">
        <ArrowLeft className="size-4" /> Mes séries
      </Link>

      {/* ------------------------------------------------------- en-tête */}
      <header className="surface overflow-hidden rounded-3xl">
        <div className="flex flex-col gap-4 p-4 sm:gap-5 sm:p-6 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <ProgressRing value={completion} size={78} stroke={7}>
              <div className="text-center">
                <div className="tabular font-display text-[0.95rem] font-semibold leading-none">
                  {Math.floor(completion)}%
                </div>
                <div className="text-[0.52rem] uppercase tracking-wide text-faint">
                  {level > 1 ? levelName(level) : goal?.short ?? 'complétée'}
                </div>
              </div>
            </ProgressRing>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {/* Nom officiel de la série : toujours affiché, non modifiable. */}
                <h1 className="font-display text-xl font-semibold sm:text-2xl lg:text-[1.7rem]">{series.name}</h1>
                <Badge tone="volt">{series.setNumber}</Badge>
                <Badge tone="neutral">{series.language}</Badge>
                {series.custom && <Badge tone="aqua" title="Visible de vous seul">Série privée</Badge>}
                {series.category && !series.custom && (
                  <Badge tone="neutral" title="Catégorie">{series.category.icon ? `${series.category.icon} ` : ''}{series.category.name}</Badge>
                )}
                {/* Quelle fois on regarde, et le nom que vous lui avez donné. */}
                {(level > 1 || levelLabel) && (
                  <Badge tone="aqua">
                    {levelName(level)}{levelLabel ? ` · ${levelLabel}` : ''}
                  </Badge>
                )}
              </div>

              {/* Surnom libre de la série — le nom officiel reste au-dessus. */}
              {series.alias && (
                <p className="mt-1 flex items-center gap-1.5 text-[0.86rem] font-medium text-accent">
                  <Pencil className="size-3.5" /> « {series.alias} »
                </p>
              )}

              <p className="tabular mt-1 text-[0.82rem] sm:text-[0.88rem]">
                <span className="font-semibold">{count(owned)}</span>
                <span className="text-muted"> / {count(total)} cartes · </span>
                <span className="font-semibold text-accent">{count(st.ownedQty ?? 0)}</span>
                <span className="text-muted"> exemplaire{(st.ownedQty ?? 0) > 1 ? 's' : ''} au total</span>
              </p>

              {series.pricesUpdatedAt && (
                <p className="mt-0.5 hidden text-[0.74rem] text-faint sm:block">
                  Prix {series.priceSource ? `(${series.priceSource})` : ''} au {dateShort(series.pricesUpdatedAt)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <label className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
              <span className="text-[0.8rem] font-medium">Suivie</span>
              <Switch
                checked={!!series.tracked}
                onChange={(tracked) => m.trackSeries.mutateAsync({ seriesId: series._id, tracked })
                  .then(() => toast.success(tracked ? 'Série suivie' : 'Série retirée du suivi'), (err) => toast.error(err.message))}
                label="Suivre cette série"
              />
            </label>

            <Button variant="secondary" onClick={() => setChecking(true)}>
              <Scan className="size-4" /> Vérifier
            </Button>

            <Button variant="primary" onClick={() => setAdding(true)}>
              <Plus className="size-4" /> Ajouter
            </Button>

            {series.custom && (
              <Button variant="secondary" onClick={() => setNewCard(true)}>
                <Plus className="size-4" /> Carte libre
              </Button>
            )}

            <Button variant="ghost" size="icon" title="Réglages : surnom, nombre de fois, couvertures des classeurs" onClick={() => setSettings(true)}>
              <Pencil className="size-4" />
            </Button>

            <Button
              variant="ghost" size="icon"
              title="Exporter mon classeur : réglages et cartes possédées, pour le recharger ailleurs"
              as="a" href={api.binders.exportUrl(series._id, series.custom)} download
            >
              <BookOpen className="size-4" />
            </Button>

            <Button
              variant="ghost" size="icon" title="Exporter la série au format d'import"
              as="a" href={api.series.exportUrl(series._id)} download
            >
              <Download className="size-4" />
            </Button>

            {/* Seule une série privée se supprime, et seulement par son propriétaire. */}
            {series.isOwner && (
              <Button
                variant="ghost" size="icon" title="Supprimer la série et ses cartes"
                className="hover:text-rose"
                onClick={async () => {
                  if (!window.confirm(`Supprimer « ${series.name} », ses ${series.totalCards} cartes et votre suivi ?`)) return;
                  await m.deleteSeries.mutateAsync({ seriesId: series._id });
                  toast.info('Série supprimée');
                  window.location.href = '/mes-series';
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        </div>

        <GoalPicker series={series} level={level} onChoose={chooseGoal} busy={m.updateSeries.isPending} />

        {/* ------------------------------------------- niveaux de la série */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line)] bg-[var(--surface-2)]/40 px-4 py-3 sm:px-6">
          <span className="text-[0.72rem] uppercase tracking-wide text-faint">Je fais cette série</span>
          <div className="-mx-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 hide-scrollbar">
            {Array.from({ length: available }).map((_, i) => {
              const n = i + 1;
              const s = progressOf(series, n);
              const label = nickname(series, n);
              const beyond = n > runs;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQuery({ level: n === 1 ? undefined : n, page: 1 })}
                  title={beyond
                    ? `Vous avez de quoi faire la série une ${n}ᵉ fois (${s.owned} cartes) — déclarez-le dans les réglages`
                    : `${s.owned} / ${count(s.total)} cartes garnies`}
                  className={cx(
                    'tabular shrink-0 rounded-xl border px-3 py-1.5 text-left text-[0.78rem] transition-all',
                    level === n
                      ? 'border-volt-400/60 bg-volt-400/15 text-accent'
                      : beyond
                        ? 'border-dashed border-[var(--line-strong)] text-[var(--text-3)] hover:text-[var(--text-1)]'
                        : 'border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-2)] hover:border-[var(--line-strong)]',
                  )}
                >
                  <span className="block font-semibold">
                    {label ?? levelName(n)}
                  </span>
                  <span className="block text-[0.7rem] opacity-70">
                    {count(s.owned)} / {count(s.total)}
                  </span>
                </button>
              );
            })}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setSettings(true)}>
            <Layers className="size-3.5" /> {runs} fois
          </Button>
        </div>

        {/* Mesures de possession, avec le détail de ce que compte chacune.
            En vue classeur on les replie : la place va aux pages. */}
        <div className={cx(
          'gap-px overflow-x-auto border-t border-[var(--line)] bg-[var(--line)] hide-scrollbar lg:grid-cols-5 lg:overflow-visible',
          binderView ? 'hidden' : 'flex lg:grid',
        )}>
          <Measure
            icon={SquareStack}
            label={level > 1 ? 'Exemplaires à ce niveau' : 'Exemplaires au total'}
            value={count(copies)}
            detail={`${count(singles)} uniques + ${count(duplicatedCopies)} en double`}
            tone="accent"
          />
          <Measure
            icon={Sparkles}
            label={level > 1 ? `Garnies pour la ${level}ᵉ fois` : 'Cartes différentes'}
            value={`${count(owned)} / ${count(total)}`}
            detail={goal ? (lvl.total === total ? goal.name : `${count(lvl.owned)} / ${count(lvl.total)} avec les tirages`) : `${Math.round(completion)} % de la série`}
            tone="mint"
          />
          <Measure
            icon={Layers}
            label="En un seul exemplaire"
            value={count(singles)}
            detail="cartes sans doublon"
          />
          <Measure
            icon={Copy}
            label="En double ou plus"
            value={count(duplicatedCopies)}
            detail={`exemplaires, sur ${count(duplicatedCards)} carte${duplicatedCards > 1 ? 's' : ''}`}
            tone="accent"
          />
          <Measure
            icon={CircleSlash}
            label="Manquantes"
            value={count(missing)}
            detail={level > 1 ? `pour la ${level}ᵉ fois` : `à trouver sur ${count(lvl.total)}`}
            tone="rose"
          />
        </div>

        <div className={cx(
          'flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--surface-2)]/50 px-4 py-2.5 sm:px-6',
          binderView ? 'hidden' : 'flex',
        )}>
          <p className="hidden text-[0.74rem] text-faint sm:block">
            {level > 1
              ? `Niveau ${level} : les cartes que vous détenez au moins ${level} fois.`
              : 'Une carte détenue en 2 exemplaires compte 2 dans « en double ou plus ».'}
          </p>
          <p className="tabular text-[0.78rem]">
            <BadgeEuro className="mr-1 inline size-3.5 text-[var(--text-3)]" />
            <span className="text-muted">Valeur {level > 1 ? 'de ce niveau ' : 'possédée '}</span>
            <span className="font-semibold text-aqua">{money(level > 1 ? lvl.valueEur : st.valueEur)}</span>
            <span className="text-faint"> sur {moneyShort(st.catalogValueEur)} au catalogue</span>
          </p>
        </div>
      </header>

      {/* --------------------------------- grille / classeur / tableau de bord */}
      <div className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5 w-fit">
        {[
          ['grille', 'Grille', LayoutGrid],
          ['classeur', 'Classeur', BookOpen],
          ['tableau', 'Tableau de bord', LayoutDashboard],
        ].map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setQuery({ vue: key === 'grille' ? undefined : key })}
            className={cx(
              'inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[0.82rem] font-medium transition-colors',
              (query.vue ?? 'grille') === key
                ? 'bg-[var(--surface-3)] text-[var(--text-1)]'
                : 'text-[var(--text-3)] hover:text-[var(--text-1)]',
            )}
          >
            <Icon className="size-4" />
            <span className={key === 'tableau' ? 'hidden sm:inline' : ''}>{label}</span>
            {key === 'tableau' ? <span className="sm:hidden">Bilan</span> : null}
          </button>
        ))}
      </div>

      {boardView ? (
        // Pas d'en-tête ici : la bannière de la série porte déjà la progression,
        // les exemplaires et la valeur — les répéter serait du bruit.
        <Board
          scope={{ seriesId: id }}
          showHeadline={false}
          showFigures={false}
          onOpenCard={(card) => setDetail(card._id)}
        />
      ) : binderView ? (
        <Binder series={series} level={level} onOpenCard={(card) => setDetail(card._id)} />
      ) : (
        <>
          <FilterBar
            query={query}
            onChange={setQuery}
            counts={counts}
            favorites={favData?.data ?? []}
            tags={tagData?.data ?? []}
            rarities={series.rarities ?? []}
          />

          <CardGrid
            cards={cards?.data}
            meta={cards?.meta}
            favorites={favData?.data ?? []}
            loading={isFetching}
            level={level}
            density={density}
            onDensity={setDensityAndStore}
            onLimit={(limit) => setQuery({ limit, page: 1 })}
            onPage={(page) => { setQuery({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            onOpen={(card) => setDetail(card._id)}
            onIncrement={increment}
            onDecrement={decrement}
            emptyTitle={query.filter === 'missing' ? 'Rien ne manque ici !' : 'Aucune carte ne correspond'}
            emptyHint={query.filter === 'missing'
              ? level > 1
                ? `Vous possédez ${level} exemplaires de chaque carte de cette série.`
                : goal ? `${goal.name} : vous avez tout.` : 'Vous possédez toutes les cartes de cette série.'
              : 'Ajustez les filtres ou la recherche.'}
            header={
              cards?.selectionValueEur ? (
                <span className="tabular hidden text-[0.78rem] text-faint sm:inline">
                  Sélection : <span className="font-semibold text-[var(--text-2)]">{money(cards.selectionValueEur)}</span>
                </span>
              ) : null
            }
          />
        </>
      )}

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
      <AddCardsModal open={adding} onClose={() => setAdding(false)} seriesId={series._id} />
      <CheckCardModal
        open={checking}
        onClose={() => setChecking(false)}
        seriesId={series._id}
        seriesName={series.name}
        onOpenDetail={(cardId) => setDetail(cardId)}
      />
      <SeriesSettings open={settings} onClose={() => setSettings(false)} series={series} />
      <NewCardModal
        open={newCard}
        onClose={() => setNewCard(false)}
        seriesId={series._id}
        onCreated={(card) => toast.success(`${card.number} — ${card.name} ajoutée au catalogue de la série`)}
      />
    </div>
  );
}

function Measure({ icon: Icon, label, value, detail, tone }) {
  const tones = {
    mint: 'text-mint', rose: 'text-rose', accent: 'text-accent', aqua: 'text-aqua',
  };
  return (
    <div className="min-w-[11rem] flex-1 bg-[var(--surface-1)] px-4 py-3 lg:min-w-0 lg:py-3.5">
      <div className="flex items-center gap-1.5 text-[0.66rem] uppercase tracking-wide text-faint">
        <Icon className="size-3.5 shrink-0" /> <span className="truncate">{label}</span>
      </div>
      <div className={cx('tabular mt-1 font-display text-xl font-semibold leading-none', tones[tone])}>
        {value}
      </div>
      {detail && <div className="tabular mt-1 text-[0.7rem] text-muted">{detail}</div>}
    </div>
  );
}
