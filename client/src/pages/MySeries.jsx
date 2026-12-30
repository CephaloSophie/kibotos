import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Boxes, ChevronDown, ChevronRight, Copy, Download, LayoutGrid, Layers, LibraryBig, List,
  Heart, Plus, Search, X,
} from 'lucide-react';
import { count, levelName, levelsAvailable, moneyShort, nickname } from '../api.js';
import { progressOf } from '../goals.js';
import { useBinderLimits, useCollectionMutations, useQueryState, useSeriesList } from '../hooks.js';
import {
  Button, Chip, EmptyState, Field, Input, Modal, Pagination, ProgressBar, Select, Spinner, cx, useToast,
} from '../components/ui.jsx';
import { CardVisual } from '../components/CardTile.jsx';
import { BinderBook, ThemePicker } from '../components/BinderBook.jsx';
import { themeByKey } from '../binderThemes.js';

const SORTS = [
  { key: 'completion', label: 'Progression' },
  { key: 'name', label: 'Nom' },
  { key: 'owned', label: 'Exemplaires' },
  { key: 'value', label: 'Valeur possédée' },
  { key: 'recent', label: 'Modifiées récemment' },
];

/**
 * « Mes séries » : celles que vous faites réellement.
 *
 * Replié, chaque série tient en un classeur (ou une ligne) qui indique combien
 * de fois vous la faites. Déplié, chaque fois devient son propre classeur, à sa
 * couverture, avec son nom et sa progression.
 */
export default function MySeries() {
  const toast = useToast();
  const [query, setQuery] = useQueryState({ page: 1, limit: 12, sort: 'completion' });
  const [expand, setExpand] = useState(() => localStorage.getItem('mySeriesExpand') === '1');
  // Étagère de classeurs par défaut ; la liste détaillée reste à un clic.
  const [view, setView] = useState(() => (localStorage.getItem('mySeriesView') === 'list' ? 'list' : 'shelf'));
  const chooseView = (v) => { localStorage.setItem('mySeriesView', v); setView(v); };
  const [creating, setCreating] = useState(false);

  const { data, isFetching } = useSeriesList({ ...query, tracked: 'true', withCards: view === 'list' ? 8 : 0 });
  const list = data?.data ?? [];

  const toggleExpand = () => {
    setExpand((v) => {
      localStorage.setItem('mySeriesExpand', v ? '0' : '1');
      return !v;
    });
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Mes séries</h1>
          <p className="mt-1 text-[0.86rem] text-muted">
            Les séries que vous collectionnez, et combien de fois vous les faites.
          </p>
          <BinderCount />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Série personnelle
          </Button>
          <Button as={Link} to="/series" variant="ghost">
            <Boxes className="size-4" /> Catalogue
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
          <Input
            defaultValue={query.q ?? ''}
            onChange={(e) => setQuery({ q: e.target.value || undefined, page: 1 })}
            placeholder="Nom, code ou numéro de série…"
            className="pl-9"
            aria-label="Rechercher une de mes séries"
          />
        </div>

        <div role="group" aria-label="Présentation" className="flex items-center gap-0.5 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
          {[
            { key: 'shelf', label: 'Classeurs', icon: LibraryBig },
            { key: 'list', label: 'Liste', icon: List },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => chooseView(key)}
              className={cx(
                'inline-flex min-h-9 items-center gap-1.5 rounded-[0.6rem] px-3 text-[0.8rem] font-medium transition-colors',
                view === key ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-2)] hover:text-[var(--text-1)]',
              )}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>

        <Chip
          active={query.starred === 'true'}
          onClick={() => setQuery({ starred: query.starred === 'true' ? undefined : 'true', page: 1 })}
          title="Seulement les classeurs marqués d'un cœur"
        >
          <Heart className="size-3.5" fill={query.starred === 'true' ? 'currentColor' : 'none'} /> Favoris
        </Chip>

        <Chip active={expand} onClick={toggleExpand}>
          {expand ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          {view === 'shelf' ? 'Un classeur par fois' : 'Détailler chaque fois'}
        </Chip>

        <Select
          value={query.sort ?? 'completion'}
          onChange={(e) => setQuery({ sort: e.target.value, page: 1 })}
          className="w-auto min-w-44"
          aria-label="Trier mes séries"
        >
          {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </Select>

        {query.q && (
          <Chip onClick={() => setQuery({ q: undefined, page: 1 })}>
            <X className="size-3.5" /> Effacer
          </Chip>
        )}
      </div>

      {isFetching && !list.length ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : !list.length && query.starred === 'true' ? (
        <EmptyState
          icon={Heart}
          title="Aucun classeur favori"
          action={<Button onClick={() => setQuery({ starred: undefined, page: 1 })}>Voir tous mes classeurs</Button>}
        >
          Touchez le cœur d'un classeur pour le retrouver ici, et dans la bibliothèque du téléphone.
        </EmptyState>
      ) : !list.length ? (
        <EmptyState
          icon={Boxes}
          title="Aucune série suivie"
          action={<Button as={Link} to="/series" variant="primary"><Boxes className="size-4" /> Choisir mes séries</Button>}
        >
          Marquez une série comme « suivie » dans le catalogue, ou créez une série personnelle
          pour y ranger des cartes qu'aucun import ne déclare.
        </EmptyState>
      ) : (
        <>
          <p className="tabular text-[0.8rem] text-muted">
            {count(data.meta.total)} série{data.meta.total > 1 ? 's' : ''} suivie{data.meta.total > 1 ? 's' : ''}
            {data.meta.pages > 1 && <span className="text-faint"> · page {data.meta.page} sur {data.meta.pages}</span>}
          </p>

          {view === 'shelf' ? (
            <div className={cx('grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6', isFetching && 'opacity-60')}>
              {list.flatMap((s) => (expand
                ? Array.from({ length: Math.max(1, s.runs ?? 1) }, (_, i) => i + 1)
                  .filter((n) => query.starred !== 'true' || s.starred?.includes(n))
                  .map((n) => <ShelfBinder key={`${s._id}-${n}`} series={s} level={n} />)
                : [<ShelfBinder key={s._id} series={s} />]))}
            </div>
          ) : (
            <div className={cx('space-y-3', isFetching && 'opacity-60')}>
              {list.map((s) => <SeriesRow key={s._id} series={s} expand={expand} />)}
            </div>
          )}

          <Pagination
            meta={data.meta}
            onPage={(page) => { setQuery({ page }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="pt-2"
          />
        </>
      )}

      <NewCustomSeries open={creating} onClose={() => setCreating(false)} onDone={(name, warning) => (warning ? toast.error(`« ${name} » créée, mais pas suivie. ${warning}`) : toast.success(`« ${name} » créée`))} />
    </div>
  );
}

/**
 * Une série rangée sur l'étagère, à sa couverture. Sans `level` : la série
 * repliée, un seul classeur marqué ×N. Avec : le classeur de ce niveau seul.
 */
function ShelfBinder({ series, level }) {
  const n = level ?? 1;
  const st = progressOf(series, n);
  const runs = Math.max(1, series.runs ?? 1);
  const missing = st.missing ?? 0;
  const at = n > 1 ? `&level=${n}` : '';

  return (
    <article className="group relative min-w-0">
      <StarBinder series={series} level={n} />
      <Link
        to={`/series/${series._id}?vue=classeur${at}`}
        className="block rounded-[0.9rem] transition-transform duration-200 ease-out hover:-translate-y-1 focus-visible:-translate-y-1"
        title={`Ouvrir le classeur « ${series.name} »${level ? ` — ${levelName(n)}` : ''}`}
      >
        <BinderBook
          series={series}
          level={n}
          stats={{
            owned: st.owned,
            total: st.total,
            runs,
            ...(level ? { level } : {}),
            valueEur: level ? st.valueEur : series.stats?.valueEur,
          }}
        />
      </Link>
      <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
        <span className="tabular min-w-0 truncate text-[0.74rem] text-muted" title={moneyShort(level ? st.valueEur : series.stats?.valueEur)}>
          {st.goal && <span className="block truncate font-semibold text-[var(--text-2)]">{st.goal.short}</span>}
          {missing > 0 ? (st.goal ? `Reste ${count(missing)}` : `${count(missing)} manquante${missing > 1 ? 's' : ''}`) : 'Rien ne manque'}
        </span>
        <Link
          to={`/series/${series._id}${n > 1 ? `?level=${n}` : ''}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-1.5 py-1 text-[0.74rem] font-medium text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text-1)]"
          title="Voir les cartes de la série"
        >
          <LayoutGrid className="size-3.5" /> Cartes
        </Link>
      </div>
    </article>
  );
}

/** Le cœur d'un classeur : un favori par classeur, partagé avec le téléphone. */
function StarBinder({ series, level }) {
  const toast = useToast();
  const m = useCollectionMutations();
  const levels = series.starred ?? [];
  const on = levels.includes(level);
  const toggle = async () => {
    try {
      await m.updateSeries.mutateAsync({ seriesId: series._id, starred: on ? levels.filter((n) => n !== level) : [...levels, level] });
    } catch (err) {
      toast.error(err.message);
    }
  };
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={m.updateSeries.isPending}
      aria-pressed={on}
      aria-label={`${on ? 'Retirer des favoris' : 'Mettre en favori'} : ${series.name}${level > 1 ? `, ${levelName(level)}` : ''}`}
      title={on ? 'Retirer des favoris' : 'Mettre en favori'}
      className={cx(
        'absolute right-1.5 top-9 z-10 grid size-10 place-items-center rounded-full transition-opacity',
        // Au repos, seuls les favoris montrent leur cœur ; au doigt, il reste toujours visible.
        on ? 'opacity-100' : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100',
      )}
    >
      <span className="grid size-8 place-items-center rounded-full bg-ink-950/65 text-white backdrop-blur-sm">
        <Heart className="size-4" fill={on ? 'currentColor' : 'none'} />
      </span>
    </button>
  );
}

function SeriesRow({ series, expand }) {
  const runs = Math.max(1, series.runs ?? 1);
  const available = levelsAvailable(series);
  const st = series.stats ?? {};
  const first = progressOf(series, 1);
  const alias = series.alias ?? null;

  return (
    <article className="surface overflow-hidden rounded-2xl">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/series/${series._id}`} className="truncate font-display text-[1.08rem] font-semibold hover:text-accent">
              {series.name}
            </Link>
            <span className="tabular rounded-md bg-[var(--surface-3)] px-1.5 py-px text-[0.7rem] font-semibold text-[var(--text-2)]">
              {series.setNumber}
            </span>
            {/* Replié : le nombre de fois que la série est faite. */}
            <span
              title={`Vous faites cette série ${runs} fois`}
              className="tabular inline-flex items-center gap-1 rounded-md border border-volt-400/45 bg-volt-400/12 px-1.5 py-px text-[0.72rem] font-semibold text-accent"
            >
              <Layers className="size-3" /> ×{runs}
            </span>
            {available > runs && (
              <span
                title={`Vous avez de quoi la faire ${available} fois`}
                className="tabular rounded-md border border-dashed border-[var(--line-strong)] px-1.5 py-px text-[0.7rem] text-[var(--text-3)]"
              >
                {available} possibles
              </span>
            )}
          </div>

          {alias && <p className="mt-0.5 truncate text-[0.8rem] text-accent">« {alias} »</p>}

          <div className="tabular mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.76rem]">
            {first.goal && <span className="font-semibold text-accent">{first.goal.name}</span>}
            <span className="text-muted">{count(first.owned)} / {count(first.total)} cartes</span>
            <span className="text-muted">{count(st.ownedQty ?? 0)} exemplaires</span>
            <span className="text-rose">{count(first.missing)} manquantes</span>
            {(st.duplicatedCopies ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-accent">
                <Copy className="size-3" /> {count(st.duplicatedCopies)} en double
              </span>
            )}
            <span className="font-semibold text-aqua">{moneyShort(st.valueEur)}</span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <ProgressBar
              value={first.completion}
              tone={first.completion >= 100 ? 'mint' : 'volt'}
              className="flex-1"
            />
            <span className="tabular w-11 shrink-0 text-right text-[0.76rem] font-semibold">
              {Math.round(first.completion)}%
            </span>
          </div>
        </div>

        {/* Aperçu : la série avec ses cartes, pas seulement des chiffres. */}
        {(series.preview ?? []).length > 0 && (
          <Link
            to={`/series/${series._id}`}
            title="Voir toutes les cartes de la série"
            className="-mx-1 flex shrink-0 gap-1 overflow-x-auto px-1 hide-scrollbar sm:max-w-[16rem]"
          >
            {series.preview.map((c) => (
              <span key={c._id} className="w-10 shrink-0 overflow-hidden rounded-md border border-[var(--line)]">
                <CardVisual card={c} owned={(c.quantity ?? 0) > 0} />
              </span>
            ))}
          </Link>
        )}

        <div className="flex shrink-0 items-center gap-1.5">
          <Button as={Link} to={`/series/${series._id}`} variant="secondary" size="sm">
            <LayoutGrid className="size-3.5" /> Cartes
          </Button>
          <Button as={Link} to={`/series/${series._id}?vue=classeur`} variant="secondary" size="sm">
            <BookOpen className="size-3.5" /> Classeur
          </Button>
        </div>
      </div>

      {/* Déplié : une entrée par fois, avec son nom et sa progression. */}
      {expand && (
        <div className="divide-y divide-[var(--line)] border-t border-[var(--line)] bg-[var(--surface-2)]/40">
          {Array.from({ length: available }).map((_, i) => {
            const n = i + 1;
            const s = progressOf(series, n);
            const label = nickname(series, n);
            const beyond = n > runs;
            return (
              <div key={n} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                <span className={cx('w-28 shrink-0 text-[0.8rem] font-semibold', beyond && 'text-[var(--text-3)]')}>
                  {label ?? levelName(n)}
                  {beyond && <span className="block text-[0.68rem] font-normal text-faint">non déclarée</span>}
                </span>
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <ProgressBar value={s.completion} tone={s.completion >= 100 ? 'mint' : 'volt'} className="flex-1" />
                  <span className="tabular w-24 shrink-0 text-right text-[0.76rem] text-muted">
                    {count(s.owned)} / {count(s.total)}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    as={Link}
                    to={`/series/${series._id}${n > 1 ? `?level=${n}` : ''}`}
                    variant="ghost"
                    size="xs"
                  >
                    Cartes
                  </Button>
                  <Button
                    as={Link}
                    to={`/series/${series._id}?vue=classeur${n > 1 ? `&level=${n}` : ''}`}
                    variant="ghost"
                    size="xs"
                  >
                    <BookOpen className="size-3" /> Classeur
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}

/** Classeurs occupés face à la limite du compte : une série faite trois fois en prend trois. */
function BinderCount() {
  const { data } = useBinderLimits();
  if (!data) return null;
  const full = data.used >= data.max;
  return (
    <p className={cx('mt-1 text-[0.8rem] tabular', full ? 'text-[var(--text-1)] font-medium' : 'text-faint')}>
      {data.used} classeur{data.used > 1 ? 's' : ''} sur {data.max}
      {full ? ' : limite atteinte, une série de plus demande d\'en libérer un ou d\'en obtenir davantage auprès de l\'administration.' : ` · encore ${data.remaining} libre${data.remaining > 1 ? 's' : ''}`}
    </p>
  );
}

/** Création d'une série personnelle, pour les cartes hors catalogue. */
function NewCustomSeries({ open, onClose, onDone }) {
  const m = useCollectionMutations();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [theme, setTheme] = useState('classique');
  const [error, setError] = useState(null);

  const submit = async () => {
    setError(null);
    try {
      const created = await m.createCustomSeries.mutateAsync({ name, setNumber: code || undefined, theme });
      onDone?.(created.name, created.warning);
      setName('');
      setCode('');
      setTheme('classique');
      onClose?.();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Nouvelle série personnelle"
      subtitle="Pour les cartes qu'aucun import ne déclare"
      footer={(
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={submit} disabled={!name.trim()} loading={m.createCustomSeries.isPending}>
            Créer
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <Field label="Nom de la série" hint="C'est vous qui le choisissez, et vous pourrez le changer.">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ex. Mes cartes sans série"
            autoFocus
          />
        </Field>
        <Field label="Code court (facultatif)" hint="Sert à numéroter les cartes, ex. « PERSO1 ». Attribué automatiquement si vide.">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="PERSO1"
            maxLength={16}
          />
        </Field>
        <div>
          <span className="mb-1.5 block text-[0.8rem] font-medium text-[var(--text-2)]">Couleur du catalogue</span>
          <div className="flex items-start gap-3">
            <div className="w-20 shrink-0">
              <BinderBook series={{ name: name.trim(), setNumber: code || 'PERSO' }} theme={themeByKey(theme) ?? undefined} compact />
            </div>
            <div className="min-w-0 flex-1">
              <ThemePicker value={theme} onChange={setTheme} series={{ name }} />
            </div>
          </div>
        </div>
        {error && (
          <p className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[0.82rem] text-rose">
            {error}
          </p>
        )}
        <p className="flex items-start gap-1.5 text-[0.76rem] text-faint">
          <Download className="mt-0.5 size-3.5 shrink-0" />
          Une fois créée, ajoutez-y des cartes à la main depuis sa page — nom, numéro, valeur et
          visuel si vous en avez un.
        </p>
      </div>
    </Modal>
  );
}
