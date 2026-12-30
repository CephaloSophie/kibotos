import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, ChevronDown, ChevronRight, ImageOff, ImagePlus, Plus, Rocket, Search, Send, Trash2, Undo2,
} from 'lucide-react';
import { count, dateInput, dateLong, imageUrl, marketPrice, money } from '../../api.js';
import { useDebounced } from '../../hooks.js';
import {
  Badge, Button, Chip, EmptyState, Field, Input, Pagination, Select, Spinner, Textarea, cx, useToast,
} from '../../components/ui.jsx';
import { ACTIONS, FIELD_LABELS, adminApi, fileToDataUrl } from '../adminApi.js';
import { CategoryLabel, Panel, Signature, StatusBadge } from '../common.jsx';
import { SubmitModal } from '../SubmitModal.jsx';
import { useAdminCategories } from './SeriesAdmin.jsx';
import GoalsPanel from './GoalsPanel.jsx';
import { GOALS } from '../../goals.js';

const BOOSTER_MAX = 50;

/** Une série du catalogue : sa fiche, ses cartes, son historique, son circuit de validation. */
export default function SeriesEditor() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'cards';
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const { data: series, isLoading, error } = useQuery({
    queryKey: ['admin', 'series', id],
    queryFn: () => adminApi.series.get(id),
  });

  if (isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>;
  if (error) return <EmptyState title="Série introuvable">{error.message}</EmptyState>;

  const rights = series.rights;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] });
  const run = async (fn, ok) => {
    try {
      await fn();
      toast.success(ok);
      refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <Link to="/series" className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted hover:text-[var(--text-1)]">
        <ArrowLeft className="size-4" /> Toutes les séries
      </Link>

      <section className="surface rounded-3xl border border-[var(--line)] p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[1.5rem] font-semibold tracking-tight">{series.name}</h1>
              <Badge tone="volt">{series.setNumber}</Badge>
              <Badge>{series.language}</Badge>
              <StatusBadge status={series.status} />
            </div>
            <div className="mt-1 text-[0.84rem] text-muted"><CategoryLabel category={series.category} /></div>
            <div className="mt-2 flex flex-col gap-0.5">
              <Signature by={series.createdBy} at={series.createdAt} verb="Créée par" />
              <Signature by={series.updatedBy} at={series.updatedAt} verb="Dernière modification par" />
              {series.publishedBy && <Signature by={series.publishedBy} at={series.publishedAt} verb="Publiée par" />}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {rights.withdraw && (
              <Button onClick={() => run(() => adminApi.series.withdraw(id), 'Envoi retiré : la série redevient un brouillon')}>
                <Undo2 className="size-4" /> Retirer de la validation
              </Button>
            )}
            {rights.submit && (
              <Button variant="primary" onClick={() => setSubmitting(true)} disabled={!series.counts.cards}>
                <Send className="size-4" /> Envoyer en validation
              </Button>
            )}
            {rights.publish && (
              <Button
                variant="success"
                disabled={!series.counts.cards}
                onClick={() => window.confirm('Publier sans validation ? Tous les collectionneurs la verront.')
                  && run(() => adminApi.series.publish(id), 'Série publiée')}
              >
                <Rocket className="size-4" /> Publier
              </Button>
            )}
            {rights.delete && (
              <Button
                variant="ghost" size="icon" title="Supprimer la série" className="hover:text-rose"
                onClick={async () => {
                  if (!window.confirm(`Supprimer « ${series.name} » et ses ${series.counts.cards} cartes ?`)) return;
                  try {
                    await adminApi.series.remove(id);
                    refresh();
                    toast.info('Série supprimée');
                    navigate('/series');
                  } catch (err) { toast.error(err.message); }
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        </div>

        {series.status === 'pending' && series.review?.assignedTo && (
          <p className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-[0.84rem]">
            En validation chez <strong>{series.review.assignedTo.displayName}</strong>, envoyée par {series.review.submittedBy?.displayName} le {dateLong(series.review.submittedAt)}.
          </p>
        )}
        {series.status === 'rejected' && series.rejection && (
          <p className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[0.84rem]">
            Refusée par <strong>{series.rejection.by?.displayName}</strong> le {dateLong(series.rejection.at)} : « {series.rejection.comment} »
          </p>
        )}

        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            ['Cartes', count(series.counts.cards)],
            ['Sans visuel', count(series.counts.withoutImage)],
            ['Sans prix', count(series.counts.withoutPrice)],
            ['Valeur du catalogue', money(series.counts.valueEur)],
            ['Collectionneurs', count(series.counts.collectors)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3 py-2">
              <dt className="text-[0.68rem] uppercase tracking-wide text-faint">{label}</dt>
              <dd className="tabular mt-0.5 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex gap-1.5">
        {[['cards', 'Cartes'], ['goals', 'Objectifs'], ['details', 'Fiche'], ['history', 'Historique']].map(([k, l]) => (
          <Chip key={k} active={tab === k} onClick={() => setParams({ tab: k })}>{l}</Chip>
        ))}
      </div>

      {tab === 'cards' && <CardsPanel series={series} />}
      {tab === 'goals' && <GoalsPanel series={series} onSaved={refresh} />}
      {tab === 'details' && <DetailsPanel series={series} onSaved={refresh} />}
      {tab === 'history' && <HistoryPanel seriesId={id} />}

      <SubmitModal
        open={submitting}
        onClose={() => setSubmitting(false)}
        label={series.name}
        onSubmit={async (body) => {
          await adminApi.series.submit(id, body);
          toast.success('Envoyée en validation');
          refresh();
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ fiche */

function DetailsPanel({ series, onSaved }) {
  const toast = useToast();
  const categories = useAdminCategories('published');
  const initial = () => ({
    name: series.name ?? '',
    code: series.code ?? '',
    setNumber: series.setNumber ?? '',
    language: series.language ?? 'FR',
    categoryId: series.categoryId ?? '',
    releaseDate: dateInput(series.releaseDate),
    printedTotal: series.printedTotal ?? '',
    boosterSize: series.booster?.size ?? '',
    boosterRepeats: !!series.booster?.countRepeats,
    source: series.source ?? '',
    priceSource: series.priceSource ?? '',
    notes: series.notes ?? '',
  });
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setForm(initial()); }, [series.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const ro = !series.rights.edit;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { boosterSize, boosterRepeats, ...fields } = form;
      // Rien de réglé : la série garde le booster par défaut (50, répétitions non comptées).
      const booster = boosterSize === '' && !boosterRepeats ? null : { size: Number(boosterSize) || BOOSTER_MAX, countRepeats: boosterRepeats };
      await adminApi.series.update(series._id, { ...fields, booster });
      toast.success('Fiche enregistrée');
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Fiche de la série">
      <form onSubmit={save} className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        {ro && (
          <p className="sm:col-span-2 text-[0.82rem] text-muted">
            {series.status === 'published'
              ? 'Une série publiée ne se modifie que par un super administrateur.'
              : 'Vous ne pouvez pas modifier cette série dans son état actuel.'}
          </p>
        )}
        <Field label="Nom officiel" id="f-name" className="sm:col-span-2"><Input id="f-name" value={form.name} onChange={set('name')} disabled={ro} /></Field>
        <Field label="Catégorie" id="f-cat">
          <Select id="f-cat" value={form.categoryId} onChange={set('categoryId')} disabled={ro}>
            {(categories.data?.data ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Langue" id="f-lang"><Input id="f-lang" value={form.language} onChange={set('language')} disabled={ro} /></Field>
        <Field label="Numéro de série" id="f-set"><Input id="f-set" value={form.setNumber} onChange={set('setNumber')} disabled={ro} /></Field>
        <Field label="Code" id="f-code"><Input id="f-code" value={form.code} onChange={set('code')} disabled={ro} /></Field>
        <Field label="Date de sortie" id="f-date"><Input id="f-date" type="date" value={form.releaseDate} onChange={set('releaseDate')} disabled={ro} /></Field>
        <Field label="Total imprimé" id="f-total"><Input id="f-total" type="number" min="0" value={form.printedTotal} onChange={set('printedTotal')} disabled={ro} /></Field>
        <fieldset className="rounded-2xl border border-[var(--line)] p-3.5 sm:col-span-2">
          <legend className="px-1 text-[0.8rem] font-semibold">Booster</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Cartes par lot d'ajout, au plus" id="f-booster" hint={`De 1 à ${BOOSTER_MAX}. Vide : ${BOOSTER_MAX}.`}>
              <Input
                id="f-booster" type="number" min="1" max={BOOSTER_MAX} inputMode="numeric"
                value={form.boosterSize} onChange={set('boosterSize')} placeholder={String(BOOSTER_MAX)} disabled={ro}
              />
            </Field>
            <label className="flex items-start gap-2 self-center text-[0.84rem]">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[var(--accent)]"
                checked={form.boosterRepeats}
                onChange={(e) => setForm((f) => ({ ...f, boosterRepeats: e.target.checked }))}
                disabled={ro}
              />
              <span>
                Une carte répétée compte à chaque fois
                <span className="block text-[0.74rem] text-muted">Décoché : deux exemplaires de la même carte ne comptent qu'une fois.</span>
              </span>
            </label>
          </div>
          <p className="mt-2 text-[0.74rem] text-muted">
            Ce que contient un booster ouvert de cette série : la fenêtre d'ajout des collectionneurs s'y arrête, et le serveur refuse un lot plus gros.
          </p>
        </fieldset>
        <Field label="Source" id="f-src"><Input id="f-src" value={form.source} onChange={set('source')} disabled={ro} /></Field>
        <Field label="Source des prix" id="f-psrc"><Input id="f-psrc" value={form.priceSource} onChange={set('priceSource')} disabled={ro} /></Field>
        <Field label="Notes internes" id="f-notes" className="sm:col-span-2"><Textarea id="f-notes" value={form.notes} onChange={set('notes')} disabled={ro} /></Field>
        {!ro && (
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" variant="primary" loading={busy}>Enregistrer</Button>
          </div>
        )}
      </form>
    </Panel>
  );
}

/* ----------------------------------------------------------------- cartes */

function CardsPanel({ series }) {
  const [q, setQ] = useState('');
  const debounced = useDebounced(q, 250);
  const [rarity, setRarity] = useState('');
  const [missing, setMissing] = useState('');
  const [sort, setSort] = useState('index');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  useEffect(() => { setPage(1); }, [debounced, rarity, missing, sort]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'series', series._id, 'cards', { q: debounced, rarity, missing, sort, page }],
    queryFn: () => adminApi.series.cards(series._id, { q: debounced, rarity, missing, sort, page, limit: 25 }),
    placeholderData: (prev) => prev,
  });
  const rights = data?.rights ?? series.rights;

  return (
    <Panel
      title={`Cartes (${count(data?.meta?.total ?? series.counts.cards)})`}
      actions={rights.edit && (
        <Button size="sm" variant={adding ? 'ghost' : 'primary'} onClick={() => setAdding((v) => !v)}>
          <Plus className="size-4" /> {adding ? 'Fermer' : 'Ajouter une carte'}
        </Button>
      )}
    >
      {adding && (
        <div className="border-b border-[var(--line)] bg-[var(--surface-2)]/40 p-4">
          <CardForm series={series} rights={rights} onDone={() => setAdding(false)} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] p-3">
        <div className="relative min-w-[12rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, numéro, illustrateur" className="h-10 pl-9" aria-label="Chercher une carte" />
        </div>
        <div className="w-40">
          <Select value={rarity} onChange={(e) => setRarity(e.target.value)} className="h-10" aria-label="Rareté">
            <option value="">Toutes raretés</option>
            {(series.rarities ?? []).map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </div>
        <div className="w-40">
          <Select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10" aria-label="Tri">
            <option value="index">Ordre de la série</option>
            <option value="name">Nom</option>
            <option value="price">Prix décroissant</option>
            <option value="updated">Modifiées récemment</option>
          </Select>
        </div>
        <Chip active={missing === 'image'} onClick={() => setMissing(missing === 'image' ? '' : 'image')}>Sans visuel</Chip>
        <Chip active={missing === 'price'} onClick={() => setMissing(missing === 'price' ? '' : 'price')}>Sans prix</Chip>
        {isFetching && <Spinner className="size-4" />}
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-12"><Spinner /></div>
      ) : !data?.data.length ? (
        <p className="px-4 py-10 text-center text-[0.86rem] text-muted">Aucune carte ne correspond.</p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {data.data.map((card) => (
            <CardRow
              key={card._id}
              card={card}
              series={series}
              rights={rights}
              open={open === card._id}
              onToggle={() => setOpen(open === card._id ? null : card._id)}
            />
          ))}
        </ul>
      )}
      <div className="p-3"><Pagination meta={data?.meta} onPage={setPage} /></div>
    </Panel>
  );
}

function CardRow({ card, series, rights, open, onToggle }) {
  const src = imageUrl(card);
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cx('flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-[var(--surface-2)]', open && 'bg-[var(--surface-2)]')}
      >
        {open ? <ChevronDown className="size-4 shrink-0 text-[var(--text-3)]" /> : <ChevronRight className="size-4 shrink-0 text-[var(--text-3)]" />}
        <span className="card-ratio w-9 shrink-0 overflow-hidden rounded-md bg-[var(--surface-3)]">
          {src ? <img src={src} alt="" loading="lazy" className="size-full object-cover" /> : <ImageOff className="m-auto mt-3 size-4 text-[var(--text-3)]" />}
        </span>
        <span className="tabular w-20 shrink-0 text-[0.8rem] text-muted">{card.number}</span>
        <span className="min-w-0 flex-1 truncate text-[0.88rem] font-medium">{card.name}</span>
        <span className="hidden w-32 truncate text-[0.78rem] text-muted md:block">{card.rarity ?? '—'}</span>
        <span className="tabular w-24 text-right text-[0.82rem]">
          {card.basePriceEur === null || card.basePriceEur === undefined ? <span className="text-faint">sans prix</span> : money(card.priceEur)}
        </span>
        <span className="tabular hidden w-16 text-right text-[0.74rem] text-faint sm:block" title="Collectionneurs qui la possèdent">
          {card.collectors ? `${card.collectors} coll.` : ''}
        </span>
      </button>
      {open && (
        <div className="border-t border-[var(--line)] bg-[var(--surface-1)] p-4">
          <CardForm series={series} rights={rights} card={card} />
        </div>
      )}
    </li>
  );
}

/** Formulaire d'une carte : création, ou modification d'une carte dépliée. */
function CardForm({ series, rights, card, onDone }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const editing = !!card;
  const [form, setForm] = useState(() => ({
    index: card?.index ?? '',
    number: card?.number ?? '',
    name: card?.name ?? '',
    rarity: card?.rarity ?? '',
    illustrator: card?.illustrator ?? '',
    basePriceEur: card?.basePriceEur ?? '',
    versions: (card?.versions ?? []).join(', '),
  }));
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const canEdit = rights.edit;
  const canPrice = rights.editPrices;
  const preview = image ?? (card ? imageUrl(card) : null);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = canEdit
        ? {
          ...form,
          index: form.index === '' ? undefined : Number(form.index),
          versions: form.versions.split(',').map((v) => v.trim()).filter(Boolean),
          ...(image ? { imageBase64: image } : {}),
        }
        : { basePriceEur: form.basePriceEur };
      if (editing) await adminApi.series.updateCard(card._id, body);
      else await adminApi.series.addCard(series._id, body);
      toast.success(editing ? 'Carte enregistrée' : 'Carte ajoutée');
      setImage(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'series'] });
      if (!editing) setForm((f) => ({ ...f, index: '', number: '', name: '', basePriceEur: '' }));
      onDone?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Supprimer la carte ${card.number} « ${card.name} » ?`)) return;
    try {
      await adminApi.series.removeCard(card._id);
      toast.info('Carte supprimée');
      queryClient.invalidateQueries({ queryKey: ['admin', 'series'] });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { setImage(await fileToDataUrl(file)); } catch (err) { toast.error(err.message); }
  };

  return (
    <form onSubmit={save} className="grid gap-4 lg:grid-cols-[9rem_1fr]">
      <div className="space-y-2">
        <div className="card-ratio w-36 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface-2)]">
          {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-[var(--text-3)]"><ImageOff className="size-6" /></div>}
        </div>
        {canEdit && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[0.78rem] font-medium text-[var(--text-2)] hover:text-[var(--text-1)]">
            <ImagePlus className="size-4" /> {preview ? 'Changer le visuel' : 'Ajouter un visuel'}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="hidden" onChange={pick} />
          </label>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Nom" id={`c-name-${card?._id ?? 'new'}`} className="sm:col-span-2">
          <Input id={`c-name-${card?._id ?? 'new'}`} value={form.name} onChange={set('name')} disabled={!canEdit} required />
        </Field>
        <Field label="Position" id={`c-idx-${card?._id ?? 'new'}`} hint={editing ? undefined : 'Vide : à la suite'}>
          <Input id={`c-idx-${card?._id ?? 'new'}`} type="number" min="1" value={form.index} onChange={set('index')} disabled={!canEdit} />
        </Field>
        <Field label="Numéro" id={`c-num-${card?._id ?? 'new'}`}>
          <Input id={`c-num-${card?._id ?? 'new'}`} value={form.number} onChange={set('number')} disabled={!canEdit} placeholder={`001/${series.setNumber}`} />
        </Field>
        <Field label="Rareté" id={`c-rar-${card?._id ?? 'new'}`}>
          <Input id={`c-rar-${card?._id ?? 'new'}`} value={form.rarity} onChange={set('rarity')} disabled={!canEdit} list="admin-rarities" />
        </Field>
        <Field label="Illustrateur" id={`c-ill-${card?._id ?? 'new'}`}>
          <Input id={`c-ill-${card?._id ?? 'new'}`} value={form.illustrator} onChange={set('illustrator')} disabled={!canEdit} />
        </Field>
        <Field
          label="Prix source (€)"
          id={`c-price-${card?._id ?? 'new'}`}
          hint={form.basePriceEur !== '' && form.basePriceEur !== null ? `Valeur retenue : ${money(marketPrice(String(form.basePriceEur).replace(',', '.')))}` : 'La valeur retenue est le prix source + 60 %'}
        >
          <Input id={`c-price-${card?._id ?? 'new'}`} inputMode="decimal" value={form.basePriceEur ?? ''} onChange={set('basePriceEur')} disabled={!canPrice} />
        </Field>
        <Field label="Versions" id={`c-ver-${card?._id ?? 'new'}`} hint="Séparées par des virgules" className="sm:col-span-2">
          <Input id={`c-ver-${card?._id ?? 'new'}`} value={form.versions} onChange={set('versions')} disabled={!canEdit} />
        </Field>

        <datalist id="admin-rarities">
          {(series.rarities ?? []).map((r) => <option key={r} value={r} />)}
        </datalist>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-3">
          <div className="flex flex-col">
            {card && <Signature by={card.createdBy} at={card.createdAt} verb="Ajoutée par" />}
            {card?.updatedBy && <Signature by={card.updatedBy} at={card.updatedAt} verb="Modifiée par" />}
            {card?.collectors > 0 && <span className="text-[0.74rem] text-faint">{card.collectors} collectionneur(s) la possèdent</span>}
          </div>
          <div className="flex gap-2">
            {editing && canEdit && !card.collectors && (
              <Button type="button" variant="ghost" className="hover:text-rose" onClick={remove}><Trash2 className="size-4" /> Supprimer</Button>
            )}
            {(canEdit || canPrice) && (
              <Button type="submit" variant="primary" loading={busy}>{editing ? 'Enregistrer' : 'Ajouter la carte'}</Button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------- historique */

function HistoryPanel({ seriesId }) {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'series', seriesId, 'history', page],
    queryFn: () => adminApi.series.history(seriesId, { page }),
    placeholderData: (prev) => prev,
  });
  if (isLoading) return <div className="grid place-items-center py-12"><Spinner /></div>;
  return (
    <Panel title="Historique">
      <AuditList entries={data?.data ?? []} />
      <div className="p-3"><Pagination meta={data?.meta} onPage={setPage} /></div>
    </Panel>
  );
}

const showGoal = ({ key, cards, versions }) => {
  const which = versions === '*' ? ', tous tirages' : versions ? `, ${versions.join(' + ')}` : '';
  return `${GOALS.find((g) => g.key === key)?.name ?? key} (${cards === '*' ? 'toutes' : cards}${which})`;
};

const show = (v) => {
  if (v === null || v === undefined || v === '') return '∅';
  if (Array.isArray(v)) return v.map((x) => (x?.key ? showGoal(x) : x)).join(', ') || '∅';
  if (typeof v === 'object' && 'size' in v) return `${v.size} ${v.countRepeats ? 'exemplaires' : 'cartes différentes'}`;
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) return new Date(v).toLocaleDateString('fr-FR');
  return String(v);
};

/** Lignes du journal : qui, quoi, sur quoi, quand, et le détail avant → après. */
export function AuditList({ entries }) {
  if (!entries.length) return <p className="px-4 py-10 text-center text-[0.86rem] text-muted">Rien dans le journal.</p>;
  return (
    <ul className="divide-y divide-[var(--line)]">
      {entries.map((e) => (
        <li key={e._id} className="px-4 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="text-[0.86rem]">
              <strong>{e.actor.displayName}</strong>{' '}
              <span className="text-muted">{ACTIONS[e.action] ?? e.action}</span>{' '}
              <span className="font-medium">{e.target.label}</span>
            </p>
            <time className="tabular text-[0.74rem] text-faint" dateTime={e.at}>{dateLong(e.at)}</time>
          </div>
          {e.changes?.length > 0 && (
            <ul className="mt-1.5 space-y-0.5">
              {e.changes.map((c) => (
                <li key={c.field} className="text-[0.78rem] text-muted">
                  <span className="text-[var(--text-2)]">{FIELD_LABELS[c.field] ?? c.field}</span> :{' '}
                  <span className="line-through decoration-[var(--text-3)]">{show(c.from)}</span> → <span className="font-medium text-[var(--text-1)]">{show(c.to)}</span>
                </li>
              ))}
            </ul>
          )}
          {e.comment && <p className="mt-1 text-[0.78rem] italic text-muted">« {e.comment} »</p>}
        </li>
      ))}
    </ul>
  );
}
