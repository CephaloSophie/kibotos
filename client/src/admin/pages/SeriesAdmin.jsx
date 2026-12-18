import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Boxes, FileArchive, FileJson, Plus, Search, Upload } from 'lucide-react';
import { count, moneyShort } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { useDebounced } from '../../hooks.js';
import {
  Button, Chip, EmptyState, Field, Input, Modal, Pagination, Select, Spinner, Switch, Textarea, useToast,
} from '../../components/ui.jsx';
import { adminApi } from '../adminApi.js';
import { CategoryLabel, PageHeader, Signature, StatusBadge } from '../common.jsx';

const STATUS_CHIPS = [
  ['', 'Toutes'], ['draft', 'Brouillons'], ['pending', 'En validation'], ['rejected', 'Refusées'], ['published', 'Publiées'],
];

export const useAdminCategories = (status) => useQuery({
  queryKey: ['admin', 'categories', status ?? 'all'],
  queryFn: () => adminApi.categories.list(status ? { status } : {}),
  staleTime: 30_000,
});

/** Séries du catalogue : à préparer, en validation, publiées. */
export default function SeriesAdmin() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const debounced = useDebounced(q, 300);
  const status = params.get('status') ?? '';
  const category = params.get('category') ?? '';
  const mine = params.get('mine') === '1';
  const page = Number(params.get('page') ?? 1);
  const sort = params.get('sort') ?? 'updated';
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const categories = useAdminCategories('published');

  const set = (next) => setParams((p) => {
    const sp = new URLSearchParams(p);
    for (const [k, v] of Object.entries(next)) { if (!v) sp.delete(k); else sp.set(k, v); }
    if (!('page' in next)) sp.delete('page');
    return sp;
  });

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'series', { q: debounced, status, category, mine, page, sort }],
    queryFn: () => adminApi.series.list({ q: debounced, status, category, mine: mine ? 1 : undefined, page, sort, limit: 20 }),
    placeholderData: (prev) => prev,
  });

  return (
    <div>
      <PageHeader
        title="Séries"
        subtitle="Préparez une série, envoyez-la en validation : une fois validée, tous les collectionneurs la voient."
        actions={(
          <>
            <Button onClick={() => setImporting(true)}><Upload className="size-4" /> Importer un JSON</Button>
            <Button variant="primary" onClick={() => setCreating(true)}><Plus className="size-4" /> Nouvelle série</Button>
          </>
        )}
      />

      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[14rem] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
            <Input
              value={q}
              onChange={(e) => { setQ(e.target.value); set({ q: e.target.value }); }}
              placeholder="Nom, code ou numéro de série"
              className="pl-9"
              aria-label="Rechercher une série"
            />
          </div>
          <div className="w-48">
            <Select value={category} onChange={(e) => set({ category: e.target.value })} aria-label="Catégorie">
              <option value="">Toutes catégories</option>
              {(categories.data?.data ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
          </div>
          <div className="w-44">
            <Select value={sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Tri">
              <option value="updated">Modifiées récemment</option>
              <option value="created">Créées récemment</option>
              <option value="name">Nom</option>
              <option value="cards">Nombre de cartes</option>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_CHIPS.map(([k, label]) => (
            <Chip
              key={k || 'all'}
              active={status === k}
              onClick={() => set({ status: k })}
              count={k ? data?.counts?.[k] : undefined}
            >
              {label}
            </Chip>
          ))}
          <span className="mx-1 h-5 w-px bg-[var(--line)]" />
          <Chip active={mine} onClick={() => set({ mine: mine ? '' : '1' })}>Les miennes</Chip>
          {isFetching && <Spinner className="ml-2 size-4" />}
        </div>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : !data?.data.length ? (
        <EmptyState icon={Boxes} title="Aucune série" action={<Button variant="primary" onClick={() => setCreating(true)}><Plus className="size-4" /> Nouvelle série</Button>}>
          Aucune série ne correspond à ces filtres.
        </EmptyState>
      ) : (
        <>
          <div className="surface overflow-hidden rounded-2xl border border-[var(--line)]">
            <ul className="divide-y divide-[var(--line)]">
              {data.data.map((s) => (
                <li key={s._id}>
                  <Link to={`/series/${s._id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-[var(--surface-2)]">
                    <div className="min-w-0 flex-1 basis-60">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[0.95rem] font-semibold">{s.name}</span>
                        <span className="text-[0.78rem] text-faint">{s.setNumber} · {s.language}</span>
                        <StatusBadge status={s.status} />
                      </div>
                      <Signature by={s.updatedBy} at={s.updatedAt} verb="Modifiée par" />
                    </div>
                    <div className="text-[0.8rem] text-muted"><CategoryLabel category={s.category} /></div>
                    <div className="tabular w-28 text-right text-[0.8rem]">
                      <div className="font-semibold">{count(s.totalCards)} cartes</div>
                      <div className="text-faint">{moneyShort(s.catalogValueEur)}</div>
                    </div>
                    {s.status === 'pending' && s.review?.assignedTo && (
                      <div className="w-full text-[0.74rem] text-faint sm:w-auto">
                        chez <strong className="text-[var(--text-2)]">{s.review.assignedTo.displayName}</strong>
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <Pagination meta={data.meta} onPage={(p) => set({ page: String(p) })} className="mt-4" />
        </>
      )}

      <CreateSeriesModal open={creating} onClose={() => setCreating(false)} categories={categories.data?.data ?? []} />
      <ImportSeriesModal open={importing} onClose={() => setImporting(false)} categories={categories.data?.data ?? []} />
    </div>
  );
}

function CreateSeriesModal({ open, onClose, categories }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: '', setNumber: '', code: '', language: 'FR', categoryId: '', releaseDate: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const categoryId = form.categoryId || categories[0]?._id || '';

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const s = await adminApi.series.create({ ...form, categoryId, releaseDate: form.releaseDate || undefined, code: form.code || undefined });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      onClose();
      navigate(`/series/${s._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nouvelle série"
      subtitle="Elle naît en brouillon : vous y ajoutez les cartes, puis vous l'envoyez en validation."
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={create} loading={busy} disabled={!form.name.trim() || !form.setNumber.trim() || !categoryId}>Créer le brouillon</Button>
        </>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Catégorie" id="ns-cat" className="sm:col-span-2">
          <Select id="ns-cat" value={categoryId} onChange={set('categoryId')}>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.icon ? `${c.icon} ` : ''}{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Nom officiel" id="ns-name" className="sm:col-span-2">
          <Input id="ns-name" value={form.name} onChange={set('name')} autoFocus />
        </Field>
        <Field label="Numéro de série" id="ns-set" hint="Court : « 103 », « OP01 »…">
          <Input id="ns-set" value={form.setNumber} onChange={set('setNumber')} />
        </Field>
        <Field label="Code" id="ns-code" hint="Facultatif : « DLR »">
          <Input id="ns-code" value={form.code} onChange={set('code')} />
        </Field>
        <Field label="Langue" id="ns-lang">
          <Input id="ns-lang" value={form.language} onChange={set('language')} maxLength={5} />
        </Field>
        <Field label="Date de sortie" id="ns-date">
          <Input id="ns-date" type="date" value={form.releaseDate} onChange={set('releaseDate')} />
        </Field>
      </div>
      {error && <p role="alert" className="mt-3 text-[0.82rem] text-rose">{error}</p>}
    </Modal>
  );
}

function ImportSeriesModal({ open, onClose, categories }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const jsonRef = useRef(null);
  const zipRef = useRef(null);
  const [json, setJson] = useState(null);
  const [zip, setZip] = useState(null);
  const [pasted, setPasted] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [mode, setMode] = useState('merge');
  const [publish, setPublish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const cat = categoryId || categories[0]?._id || '';

  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      let res;
      if (json || zip) {
        const fd = new FormData();
        if (json) fd.append('json', json); else fd.append('json', pasted);
        if (zip) fd.append('images', zip);
        fd.append('categoryId', cat);
        fd.append('mode', mode);
        if (publish) fd.append('publish', 'true');
        res = await adminApi.series.importFiles(fd);
      } else {
        res = await adminApi.series.importJson({ ...JSON.parse(pasted), categoryId: cat, mode, publish });
      }
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(`${res.series.name} : ${res.cardsImported} cartes, ${res.imagesWritten} visuels`);
      onClose();
      navigate(`/series/${res.seriesId}`);
    } catch (err) {
      setError(err instanceof SyntaxError ? `JSON invalide : ${err.message}` : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Importer une série"
      subtitle="Un JSON (series + cards), visuels en base64 dans le JSON ou dans une archive ZIP."
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={go} loading={busy} disabled={!cat || (!json && !pasted.trim())}>
            <Upload className="size-4" /> Importer
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        <Field label="Catégorie" id="imp-cat">
          <Select id="imp-cat" value={cat} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.icon ? `${c.icon} ` : ''}{c.name}</option>)}
          </Select>
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => jsonRef.current?.click()}><FileJson className="size-4" /> {json ? json.name : 'Fichier JSON'}</Button>
          <Button onClick={() => zipRef.current?.click()}><FileArchive className="size-4" /> {zip ? zip.name : 'Archive ZIP (facultatif)'}</Button>
          <input ref={jsonRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => setJson(e.target.files?.[0] ?? null)} />
          <input ref={zipRef} type="file" accept=".zip,application/zip" className="hidden" onChange={(e) => setZip(e.target.files?.[0] ?? null)} />
        </div>
        {!json && (
          <Field label="…ou collez le JSON" id="imp-paste">
            <Textarea id="imp-paste" value={pasted} onChange={(e) => setPasted(e.target.value)} className="min-h-32 font-mono text-[0.78rem]" spellCheck={false} />
          </Field>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[0.82rem] text-muted">Si la série existe déjà :</span>
          <Chip active={mode === 'merge'} onClick={() => setMode('merge')}>Mettre à jour</Chip>
          <Chip active={mode === 'replace'} onClick={() => setMode('replace')}>Remplacer les cartes</Chip>
        </div>
        {user.role === 'superadmin' && (
          <label className="flex items-center gap-3 text-[0.84rem]">
            <Switch checked={publish} onChange={setPublish} label="Publier tout de suite" />
            Publier tout de suite, sans validation
          </label>
        )}
        <p className="text-[0.76rem] text-faint">
          Une nouvelle série arrive en brouillon. Les cartes déjà possédées par des collectionneurs ne sont jamais retirées, même en mode « Remplacer ».
        </p>
        {error && <p role="alert" className="text-[0.82rem] text-rose">{error}</p>}
      </div>
    </Modal>
  );
}
