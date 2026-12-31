import { useMemo, useState } from 'react';
import { ArrowLeftRight, ClipboardCopy, Printer, Search } from 'lucide-react';
import { count, counted, money, plural } from '../../../shared/format/numbers.js';
import { useDebounced } from '../../../shared/hooks/useDebounced.js';
import { useQueryState } from '../../../shared/hooks/useQueryState.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { SkeletonGrid } from '../../../shared/ui/SkeletonGrid.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { TradePrint } from '../components/TradePrint.jsx';
import { TradeRow } from '../components/TradeRow.jsx';
import { TRADE_TABS, tradeListLines } from '../domain/tradeTabs.js';
import { bySeries, publicTitle, totals, TRADE_SORTS, tradeView } from '../domain/tradeView.js';
import { useTradebook } from '../tradebookQueries.js';

const PER_PAGE = 120;

/**
 * Le carnet d'échange : ce qu'on cherche, ce qu'on peut céder, toutes séries
 * réunies. Le même que sur le téléphone ; ici, il s'imprime et se copie.
 */
export function Tradebook() {
  const toast = useToast();
  const [query, setQuery] = useQueryState({ liste: 'cherche', tri: 'classeur' });
  const [shown, setShown] = useState(PER_PAGE);
  // Le champ garde ce qu'on tape ; l'adresse le suit, plus lentement que des doigts pressés.
  const [typed, setTyped] = useState(query.q ?? '');
  const search = useDebounced(typed, 150);
  const { data: book, isLoading, error } = useTradebook();
  const tab = TRADE_TABS.find((t) => t.key === query.liste) ?? TRADE_TABS[0];

  const cards = useMemo(
    () => tradeView(book ?? [], tab, { seriesId: query.serie, search, sort: query.tri }),
    [book, tab, query.serie, query.tri, search],
  );
  const amounts = useMemo(
    () => Object.fromEntries(TRADE_TABS.map((t) => [t.key, (book ?? []).reduce((n, s) => n + s.cards.filter(t.keeps).length, 0)])),
    [book],
  );
  const lines = useMemo(
    () => tradeListLines(tab, bySeries(cards).map((group) => ({ title: publicTitle(group.series), cards: group.cards }))),
    [tab, cards],
  );
  const { copies, value } = totals(cards, tab);
  const groups = query.tri === 'classeur' ? bySeries(cards.slice(0, shown)) : [{ series: null, cards: cards.slice(0, shown) }];
  const change = (patch) => { setShown(PER_PAGE); setQuery(patch); };

  const copy = () => navigator.clipboard.writeText([`${tab.label} :`, ...lines.map((l) => `\n${l.title}\n${l.numbers}`)].join('\n'))
    .then(() => toast.success('Liste copiée : collez-la dans un message'), () => toast.error('La liste n\'a pas pu être copiée'));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Carnet d'échange</h1>
          <p className="mt-1 text-[0.86rem] text-muted">Ce que vous cherchez, ce que vous pouvez échanger, tous classeurs réunis.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={copy} disabled={!cards.length}><ClipboardCopy className="size-4" /> Copier la liste</Button>
          <Button variant="secondary" onClick={() => window.print()} disabled={!cards.length}><Printer className="size-4" /> Imprimer</Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {TRADE_TABS.map((t) => (
            <Chip key={t.key} active={t === tab} count={book && t.key !== 'tout' ? count(amounts[t.key]) : undefined} onClick={() => change({ liste: t.key })}>{t.label}</Chip>
          ))}
        </div>
        <div className="relative min-w-0 flex-1 basis-full sm:basis-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
          <Input type="search" className="pl-9" value={typed} onChange={(e) => { setTyped(e.target.value); change({ q: e.target.value }); }} placeholder="Numéro ou nom" aria-label="Chercher un numéro, un nom ou une série" />
        </div>
        <div className="min-w-0 flex-1 sm:flex-none"><Select className="sm:w-auto sm:max-w-60" aria-label="Classeur" value={query.serie ?? ''} onChange={(e) => change({ serie: e.target.value })}>
          <option value="">Tous les classeurs</option>
          {(book ?? []).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </Select></div>
        <div className="min-w-0 flex-1 sm:flex-none"><Select className="sm:w-auto" aria-label="Ordre" value={query.tri} onChange={(e) => change({ tri: e.target.value })}>
          {TRADE_SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </Select></div>
      </div>

      {isLoading && <SkeletonGrid n={8} />}
      {error && <p className="text-sm text-coral">{error.message}</p>}
      {book && cards.length > 0 && (
        <p className="text-sm text-muted">{counted(copies, tab.unit)} {tab.goal} · {money(value)}</p>
      )}

      {groups.map((group) => group.cards.length > 0 && (
        <section key={group.series?.id ?? 'toutes'} className="space-y-3">
          {group.series && (
            <h2 className="font-display text-lg font-semibold">
              {group.series.title}
              {group.series.place && <span className="ml-2 text-sm font-normal text-muted">{group.series.place}</span>}
            </h2>
          )}
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {group.cards.map((card) => <TradeRow key={card.id} card={card} tab={tab} showSeries={!group.series} />)}
          </div>
        </section>
      ))}

      {cards.length > shown && (
        <div className="text-center">
          <Button variant="secondary" onClick={() => setShown(shown + PER_PAGE)}>Afficher la suite ({count(cards.length - shown)} carte{plural(cards.length - shown)})</Button>
        </div>
      )}
      {book && !cards.length && <EmptyState icon={ArrowLeftRight} title={search ? 'Aucune carte' : 'Rien dans cette liste'}>{search ? `Rien ne répond à « ${search} ».` : tab.empty}</EmptyState>}
      <TradePrint title={`${tab.label} · ${counted(copies, tab.unit)}`} lines={lines} />
    </div>
  );
}
