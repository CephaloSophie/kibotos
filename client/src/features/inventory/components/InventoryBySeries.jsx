import { useMemo } from 'react';
import { Library, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { count, money } from '../../../shared/format/numbers.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Chip } from '../../../shared/ui/Chip.jsx';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Pagination } from '../../../shared/ui/Pagination.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { SkeletonGrid } from '../../../shared/ui/SkeletonGrid.jsx';
import { useInventorySeries } from '../inventoryQueries.js';

export function InventoryBySeries({ query, setQuery }) {
  const params = useMemo(() => ({
    q: query.q || undefined,
    owned: query.possedee || undefined,
    known: query.connue || undefined,
    tracked: query.suivie || undefined,
    sort: query.tri || undefined,
    page: query.page || 1,
    limit: 25,
  }), [query]);

  const { data, isLoading } = useInventorySeries(params);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <Input
            className="pl-9"
            placeholder="Nom, code ou numéro de série…"
            defaultValue={query.q ?? ''}
            onChange={(e) => setQuery({ q: e.target.value || undefined, page: undefined })}
          />
        </div>
        <Select
          className="w-auto"
          value={query.tri ?? ''}
          onChange={(e) => setQuery({ tri: e.target.value || undefined, page: undefined })}
        >
          <option value="">Suivies d'abord</option>
          <option value="name">Nom</option>
          <option value="owned">Exemplaires</option>
          <option value="completion">Progression</option>
          <option value="missing">Manquantes</option>
          <option value="value">Valeur</option>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Chip active={query.possedee === 'true'}
          onClick={() => setQuery({ possedee: query.possedee === 'true' ? undefined : 'true', page: undefined })}>
          Possédée
        </Chip>
        <Chip active={query.possedee === 'false'}
          onClick={() => setQuery({ possedee: query.possedee === 'false' ? undefined : 'false', page: undefined })}>
          Aucune carte
        </Chip>
        <Chip active={query.connue === 'true'}
          onClick={() => setQuery({ connue: query.connue === 'true' ? undefined : 'true', page: undefined })}>
          Série connue
        </Chip>
        <Chip active={query.connue === 'false'}
          onClick={() => setQuery({ connue: query.connue === 'false' ? undefined : 'false', page: undefined })}>
          Série personnelle
        </Chip>
        <Chip active={query.suivie === 'true'}
          onClick={() => setQuery({ suivie: query.suivie === 'true' ? undefined : 'true', page: undefined })}>
          Suivie
        </Chip>
      </div>

      {isLoading && !data ? <SkeletonGrid n={6} /> : null}

      {data?.data?.length ? (
        <>
          <div className="overflow-x-auto rounded-2xl border border-[var(--line)]">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-[var(--surface-2)] text-left text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3">Série</th>
                  <th className="px-3 py-3 text-right">Catalogue</th>
                  <th className="px-3 py-3 text-right">Différentes</th>
                  <th className="px-3 py-3 text-right">Exemplaires</th>
                  <th className="px-3 py-3 text-right">En classeur</th>
                  <th className="px-3 py-3 text-right">Supplémentaires</th>
                  <th className="px-3 py-3 text-right">Manquantes</th>
                  <th className="px-3 py-3 text-right">Valeur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {data.data.map((s) => (
                  <tr key={s._id} className="hover:bg-[var(--surface-2)]">
                    <td className="px-4 py-3">
                      <Link to={`/series/${s._id}`} className="font-semibold text-slate-100 hover:text-amber-300">
                        {s.name}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone="neutral">{s.setNumber}</Badge>
                        {s.runs > 1 ? <Badge tone="volt">×{s.runs}</Badge> : null}
                        {!s.known ? <Badge tone="amber">personnelle</Badge> : null}
                        {s.tracked ? <Badge tone="success">suivie</Badge> : null}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right text-slate-400">{count(s.totalCards)}</td>
                    <td className="px-3 py-3 text-right">{count(s.owned)}</td>
                    <td className="px-3 py-3 text-right font-semibold">{count(s.copies)}</td>
                    <td className="px-3 py-3 text-right">
                      {count(s.binderCopies)}
                      <span className="text-slate-500"> / {count(s.binderCapacity)}</span>
                    </td>
                    <td className="px-3 py-3 text-right text-amber-300">{count(s.extras)}</td>
                    <td className="px-3 py-3 text-right text-rose-300">{count(s.missing)}</td>
                    <td className="px-3 py-3 text-right">{money(s.valueEur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onPage={(p) => setQuery({ page: p })} />
        </>
      ) : null}

      {!isLoading && !data?.data?.length ? (
        <EmptyState icon={Library} title="Aucune série ne correspond">
          Modifiez les filtres pour élargir la recherche.
        </EmptyState>
      ) : null}
    </div>
  );
}
