import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useAuth } from '../../auth.jsx';
import { useDebounced } from '../../hooks.js';
import { Chip, Field, Input, Pagination, Select, Spinner } from '../../components/ui.jsx';
import { adminApi } from '../adminApi.js';
import { PageHeader, Panel } from '../common.jsx';
import { AuditList } from './SeriesEditor.jsx';

const TYPES = [['', 'Tout'], ['series', 'Séries'], ['card', 'Cartes'], ['category', 'Catégories'], ['user', 'Comptes']];

/**
 * Journal : chaque modification, avec son auteur, sa date et son heure, et le
 * détail avant → après. Un contributeur n'y voit que ses propres actions.
 */
export default function Audit() {
  const { can } = useAuth();
  const all = can('audit.readAll');
  const [type, setType] = useState('');
  const [actor, setActor] = useState('');
  const [q, setQ] = useState('');
  const debounced = useDebounced(q, 250);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const actors = useQuery({ queryKey: ['admin', 'audit', 'actors'], queryFn: adminApi.audit.actors, enabled: all });
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'audit', { type, actor, q: debounced, from, to, page }],
    queryFn: () => adminApi.audit.list({
      type, actor, q: debounced, page,
      from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
      to: to ? new Date(`${to}T23:59:59`).toISOString() : undefined,
    }),
    placeholderData: (prev) => prev,
  });
  const reset = (fn) => (e) => { fn(e?.target ? e.target.value : e); setPage(1); };

  return (
    <div>
      <PageHeader
        title="Journal"
        subtitle={all ? 'Toutes les modifications de l\'administration.' : 'Vos propres modifications.'}
      />

      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map(([k, l]) => <Chip key={k || 'all'} active={type === k} onClick={() => reset(setType)(k)}>{l}</Chip>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Élément" id="au-q">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
              <Input id="au-q" value={q} onChange={reset(setQ)} placeholder="Nom de série, de carte…" className="pl-9" />
            </div>
          </Field>
          {all && (
            <Field label="Auteur" id="au-actor">
              <Select id="au-actor" value={actor} onChange={reset(setActor)}>
                <option value="">Tout le monde</option>
                {(actors.data?.data ?? []).filter((a) => a._id).map((a) => (
                  <option key={a._id} value={a._id}>{a.displayName} ({a.n})</option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Du" id="au-from"><Input id="au-from" type="date" value={from} onChange={reset(setFrom)} /></Field>
          <Field label="Au" id="au-to"><Input id="au-to" type="date" value={to} onChange={reset(setTo)} /></Field>
        </div>
      </div>

      {isLoading ? <div className="grid place-items-center py-16"><Spinner /></div> : (
        <Panel>
          <AuditList entries={data?.data ?? []} />
          <div className="p-3"><Pagination meta={data?.meta} onPage={setPage} /></div>
        </Panel>
      )}
    </div>
  );
}
