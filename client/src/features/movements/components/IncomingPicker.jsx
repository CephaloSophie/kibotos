import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { money } from '../../../shared/format/numbers.js';
import { useDebounced } from '../../../shared/hooks/useDebounced.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { CardVisual } from '../../cards/components/CardVisual.jsx';
import { imageUrl } from '../../cards/domain/imageUrl.js';
import { seriesApi } from '../../series/seriesApi.js';
import { useTrackedSeries } from '../../series/seriesQueries.js';

/** Choix de la carte reçue : recherche par numéro ou par nom dans le catalogue. */
export function IncomingPicker({ value, onPick, excludeId }) {
  const [term, setTerm] = useState('');
  const [seriesId, setSeriesId] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const debounced = useDebounced(term, 300);
  const { data: tracked } = useTrackedSeries();

  const options = useMemo(() => tracked?.data ?? [], [tracked]);

  // On cherche dans tout le catalogue : une carte reçue peut venir d'une
  // série qu'on ne collectionne pas encore.
  useEffect(() => {
    let alive = true;
    if (!debounced || debounced.length < 2) { setResults([]); return undefined; }
    setBusy(true);
    seriesApi.searchCards({ q: debounced, limit: 10, seriesId: seriesId || undefined })
      .then((res) => { if (alive) setResults(res?.data ?? []); })
      .catch(() => { if (alive) setResults([]); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [debounced, seriesId]);

  if (value) {
    return (
      <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/5 p-3">
        <div className="mb-2 text-xs uppercase tracking-wide text-emerald-300">Elle arrive</div>
        <div className="flex gap-3">
          <div className="w-20 shrink-0"><CardVisual card={value} trueColor /></div>
          <div className="min-w-0 text-sm">
            <div className="truncate font-semibold text-slate-100">{value.name}</div>
            <div className="text-slate-400">{value.number}</div>
            <div className="mt-1 text-amber-300">{money(value.priceEur)}</div>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => onPick(null)}>Changer</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-3">
      <div className="mb-2 text-xs uppercase tracking-wide text-slate-400">Elle arrive</div>
      <Select value={seriesId} onChange={(e) => setSeriesId(e.target.value)} className="mb-2">
        <option value="">Dans mes séries suivies…</option>
        {options.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
      </Select>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
        <Input
          className="pl-9"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="N° ou nom de la carte reçue"
        />
      </div>
      <div className="mt-2 max-h-44 space-y-1 overflow-auto">
        {busy ? <div className="px-2 py-1 text-xs text-slate-500">Recherche…</div> : null}
        {!busy && debounced.length >= 2 && !results.length
          ? <div className="px-2 py-1 text-xs text-slate-500">Aucune carte trouvée</div>
          : null}
        {results.filter((c) => String(c._id) !== String(excludeId)).map((c) => (
          <button
            key={c._id}
            type="button"
            onClick={() => onPick(c)}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface-2)]"
          >
            <img
              src={imageUrl(c) ?? ''}
              alt=""
              className="h-10 w-7 rounded object-cover"
              onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
            />
            <span className="min-w-0 flex-1 truncate">{c.number} · {c.name}</span>
            <span className="text-xs text-amber-300">{money(c.priceEur)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
