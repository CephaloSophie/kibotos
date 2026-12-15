import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronDown, History, Layers, Minus, Plus, Repeat2, Trash2, Undo2,
} from 'lucide-react';
import { api, count, dateLong, dateShort, money } from '../api.js';
import { useBatch, useBatches, useCollectionMutations } from '../hooks.js';
import {
  Badge, Button, EmptyState, Input, Pagination, Spinner, cx, useToast,
} from '../components/ui.jsx';
import { CardVisual } from '../components/CardTile.jsx';

/**
 * Historique des lots d'ajout. Chaque lot reste modifiable après validation :
 * corriger une quantité, remplacer une carte, retirer une ligne, annuler le lot.
 */
export default function Batches() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const openId = params.get('lot');

  const { data, isFetching } = useBatches({ page, limit: 20 });
  const list = data?.data ?? [];

  useEffect(() => {
    if (!openId && list.length) {
      setParams((p) => { const n = new URLSearchParams(p); n.set('lot', list[0]._id); return n; }, { replace: true });
    }
  }, [openId, list, setParams]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Historique des ajouts</h1>
        <p className="mt-1 text-[0.86rem] text-muted">
          Chaque validation forme un lot, que vous pouvez corriger ou annuler après coup.
        </p>
      </header>

      {isFetching && !list.length ? (
        <div className="grid place-items-center py-20"><Spinner /></div>
      ) : !list.length ? (
        <EmptyState icon={History} title="Aucun lot pour le moment">
          Les cartes ajoutées via la fenêtre « Ajouter des cartes » apparaîtront ici.
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-3">
            {list.map((b) => (
              <BatchCard
                key={b._id}
                batch={b}
                expanded={openId === b._id}
                onToggle={() => setParams((p) => {
                  const n = new URLSearchParams(p);
                  if (openId === b._id) n.delete('lot'); else n.set('lot', b._id);
                  return n;
                }, { replace: true })}
              />
            ))}
          </ul>

          <Pagination
            meta={data.meta}
            onPage={(next) => setParams((p) => {
              const n = new URLSearchParams(p); n.set('page', String(next)); return n;
            })}
          />
        </>
      )}
    </div>
  );
}

function BatchCard({ batch, expanded, onToggle }) {
  const toast = useToast();
  const { data: full, refetch } = useBatch(expanded ? batch._id : null);
  const m = useCollectionMutations();
  const lines = full?.lines ?? batch.lines;

  return (
    <li className={cx('surface overflow-hidden rounded-2xl transition-shadow', expanded && 'shadow-lift')}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-4 text-left"
        aria-expanded={expanded}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--surface-3)]">
          <Layers className="size-5 text-accent" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[0.92rem] font-semibold">
              {batch.totals.lines} carte{batch.totals.lines > 1 ? 's' : ''}
            </span>
            <Badge tone="volt">{count(batch.totals.copies)} ex.</Badge>
            {batch.totals.newCards > 0 && <Badge tone="mint">{batch.totals.newCards} nouvelle{batch.totals.newCards > 1 ? 's' : ''}</Badge>}
            <span className="tabular text-[0.82rem] font-semibold text-aqua">{money(batch.totals.valueEur)}</span>
          </span>
          <span className="tabular mt-0.5 block text-[0.74rem] text-faint">{dateLong(batch.createdAt)}</span>
        </span>

        <span className="hidden shrink-0 gap-1 sm:flex">
          {batch.lines.slice(0, 5).map((l) => (
            <span key={l._id} className="w-7 overflow-hidden rounded-md border border-[var(--line)]">
              <CardVisual card={l.card} />
            </span>
          ))}
        </span>

        <ChevronDown className={cx('size-4 shrink-0 text-[var(--text-3)] transition-transform', expanded && 'rotate-180')} />
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-[var(--line)] p-4 anim-rise">
          <ul className="space-y-2.5">
            {lines.map((l) => (
              <HistoryLine key={l._id} batchId={batch._id} line={l} onChanged={refetch} />
            ))}
          </ul>

          <div className="flex items-center justify-between gap-2 pt-1">
            <p className="text-[0.74rem] text-faint">
              Retirer une ligne reprend les exemplaires correspondants dans la collection.
            </p>
            <Button
              variant="danger" size="sm"
              onClick={async () => {
                if (!window.confirm('Annuler tout ce lot ? Les exemplaires ajoutés seront retirés de la collection.')) return;
                await m.cancelBatch.mutateAsync({ batchId: batch._id });
                toast.info('Lot annulé');
              }}
            >
              <Undo2 className="size-4" /> Annuler le lot
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

function HistoryLine({ batchId, line, onChanged }) {
  const toast = useToast();
  const m = useCollectionMutations();
  const [replacing, setReplacing] = useState(false);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);

  const setQuantity = async (quantity) => {
    if (quantity < 1) return;
    await m.updateLine.mutateAsync({ batchId, lineId: line._id, quantity });
    onChanged?.();
  };

  const replace = async () => {
    if (!ref.trim()) return;
    setBusy(true);
    try {
      const res = await api.collection.resolve(ref.trim(), String(line.seriesId));
      const card = res.card ?? res.cards?.[0];
      if (!card) throw new Error('Carte introuvable');
      await m.updateLine.mutateAsync({ batchId, lineId: line._id, cardId: card._id });
      toast.success(`Remplacée par ${card.number} — ${card.name}`);
      setReplacing(false);
      setRef('');
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/50 p-2.5">
      <div className="flex items-center gap-3">
        <span className="w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--line)]">
          <CardVisual card={line.card} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="tabular text-[0.72rem] font-semibold text-accent">{line.card.number}</span>
            <span className="truncate text-[0.84rem] font-medium">{line.card.name}</span>
          </span>
          <span className="tabular mt-0.5 block text-[0.7rem] text-faint">
            {dateShort(line.acquiredAt)} · {money(line.card.priceEur)}
            {line.currentQuantity !== undefined && ` · en collection ×${line.currentQuantity}`}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--surface-1)] p-0.5">
          <button
            type="button" onClick={() => setQuantity(line.quantity - 1)} disabled={line.quantity <= 1}
            className="grid size-6 place-items-center rounded-md text-[var(--text-2)] hover:bg-[var(--surface-3)] disabled:opacity-40"
            aria-label="Diminuer"
          >
            <Minus className="size-3" />
          </button>
          <span className="tabular w-6 text-center text-[0.8rem] font-semibold">{line.quantity}</span>
          <button
            type="button" onClick={() => setQuantity(line.quantity + 1)}
            className="grid size-6 place-items-center rounded-md text-accent hover:bg-volt-400/20"
            aria-label="Augmenter"
          >
            <Plus className="size-3" />
          </button>
        </span>

        <Button variant="ghost" size="iconSm" title="Remplacer la carte" onClick={() => setReplacing((v) => !v)}>
          <Repeat2 className="size-3.5" />
        </Button>
        <Button
          variant="ghost" size="iconSm" className="hover:text-rose" title="Retirer du lot"
          onClick={async () => {
            await m.removeLine.mutateAsync({ batchId, lineId: line._id });
            toast.info(`${line.card.number} retirée`);
            onChanged?.();
          }}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>

      {replacing && (
        <div className="mt-2.5 flex items-center gap-2 anim-rise">
          <Input
            autoFocus value={ref}
            onChange={(e) => setRef(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); replace(); } }}
            placeholder="Nouvelle référence, ex. 72/103"
            className="h-9 text-[0.84rem]"
          />
          <Button size="sm" variant="primary" loading={busy} onClick={replace}>Remplacer</Button>
        </div>
      )}
    </li>
  );
}
