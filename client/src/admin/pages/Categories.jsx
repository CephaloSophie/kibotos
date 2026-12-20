import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderTree, Pencil, Plus, Rocket, Send, Trash2, Undo2 } from 'lucide-react';
import { count } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import {
  Button, EmptyState, Field, Input, Modal, Spinner, Textarea, useToast,
} from '../../components/ui.jsx';
import { adminApi } from '../adminApi.js';
import { PageHeader, Signature, StatusBadge } from '../common.jsx';
import { SubmitModal } from '../SubmitModal.jsx';

/**
 * Catégories : le niveau au-dessus des séries. Un super administrateur les
 * crée et les publie ; un contributeur ou un administrateur en propose, qu'un
 * super administrateur valide.
 */
export default function Categories() {
  const { can } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(null);
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'categories', 'all'], queryFn: () => adminApi.categories.list() });
  const manage = can('category.manage');

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] });
  const run = async (fn, ok) => {
    try { await fn(); toast.success(ok); refresh(); } catch (err) { toast.error(err.message); }
  };

  return (
    <div>
      <PageHeader
        title="Catégories"
        subtitle="Pokémon, One Piece, Dragon Ball, football… Chaque série appartient à une catégorie."
        actions={(
          <Button variant="primary" onClick={() => setEditing({})}>
            <Plus className="size-4" /> {manage ? 'Nouvelle catégorie' : 'Proposer une catégorie'}
          </Button>
        )}
      />

      {isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : !data?.data.length ? (
        <EmptyState icon={FolderTree} title="Aucune catégorie" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.data.map((c) => (
            <article key={c._id} className="surface flex flex-col gap-3 rounded-2xl border border-[var(--line)] p-4">
              <div className="flex items-start gap-3">
                <span
                  className="grid size-11 shrink-0 place-items-center rounded-xl text-xl"
                  style={{ background: `${c.color ?? '#7c8aa5'}33`, boxShadow: `inset 0 0 0 1px ${c.color ?? '#7c8aa5'}66` }}
                  aria-hidden
                >
                  {c.icon ?? c.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-[1.05rem] font-semibold">{c.name}</h2>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-[0.76rem] text-faint">
                    {c.publisher ? <><span className="text-muted">{c.publisher}</span> · </> : null}{c.slug}
                  </p>
                  {c.description && <p className="mt-1 text-[0.82rem] text-muted">{c.description}</p>}
                </div>
              </div>

              <p className="tabular text-[0.8rem] text-muted">
                {count(c.series?.published ?? 0)} série(s) publiée(s)
                {c.seriesTotal > (c.series?.published ?? 0) && ` · ${count(c.seriesTotal - (c.series?.published ?? 0))} en préparation`}
                {' · '}{count(c.followers)} collectionneur(s)
              </p>

              <div className="flex flex-col gap-0.5">
                <Signature by={c.createdBy} at={c.createdAt} verb="Créée par" />
                {c.updatedBy && c.updatedAt !== c.createdAt && <Signature by={c.updatedBy} at={c.updatedAt} verb="Modifiée par" />}
                {c.status === 'pending' && c.review?.assignedTo && (
                  <span className="text-[0.74rem] text-faint">En validation chez <strong className="text-[var(--text-2)]">{c.review.assignedTo.displayName}</strong></span>
                )}
                {c.status === 'rejected' && c.rejection && (
                  <span className="text-[0.76rem] text-rose">Refusée par {c.rejection.by?.displayName} : « {c.rejection.comment} »</span>
                )}
              </div>

              <div className="mt-auto flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
                {c.rights.edit && <Button size="sm" onClick={() => setEditing(c)}><Pencil className="size-3.5" /> Modifier</Button>}
                {c.rights.submit && <Button size="sm" variant="primary" onClick={() => setSubmitting(c)}><Send className="size-3.5" /> Envoyer en validation</Button>}
                {c.rights.withdraw && <Button size="sm" onClick={() => run(() => adminApi.categories.withdraw(c._id), 'Envoi retiré')}><Undo2 className="size-3.5" /> Retirer</Button>}
                {c.rights.publish && <Button size="sm" variant="success" onClick={() => run(() => adminApi.categories.publish(c._id), 'Catégorie publiée')}><Rocket className="size-3.5" /> Publier</Button>}
                {c.rights.delete && (
                  <Button
                    size="sm" variant="ghost" className="ml-auto hover:text-rose"
                    onClick={() => window.confirm(`Supprimer la catégorie « ${c.name} » ?`) && run(() => adminApi.categories.remove(c._id), 'Catégorie supprimée')}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <CategoryModal category={editing} onClose={() => setEditing(null)} onSaved={refresh} manage={manage} />
      <SubmitModal
        open={!!submitting}
        type="category"
        label={submitting?.name}
        onClose={() => setSubmitting(null)}
        onSubmit={async (body) => {
          await adminApi.categories.submit(submitting._id, body);
          toast.success('Envoyée en validation');
          refresh();
        }}
      />
    </div>
  );
}

function CategoryModal({ category, onClose, onSaved, manage }) {
  const toast = useToast();
  const open = !!category;
  const isNew = open && !category._id;
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null);
  if (open && last !== category) {
    setLast(category);
    setForm({
      name: category.name ?? '',
      slug: category.slug ?? '',
      publisher: category.publisher ?? '',
      icon: category.icon ?? '',
      color: category.color ?? '#7c8aa5',
      description: category.description ?? '',
      order: category.order ?? 100,
    });
  }
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...form, slug: form.slug || undefined, order: Number(form.order) || 0 };
      if (isNew) await adminApi.categories.create(body);
      else await adminApi.categories.update(category._id, body);
      toast.success(isNew ? (manage ? 'Catégorie créée et publiée' : 'Proposition enregistrée en brouillon') : 'Catégorie enregistrée');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isNew ? (manage ? 'Nouvelle catégorie' : 'Proposer une catégorie') : 'Modifier la catégorie'}
      subtitle={isNew && !manage ? 'Elle sera publiée après validation par un super administrateur.' : undefined}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={save} loading={busy} disabled={!form.name?.trim()}>Enregistrer</Button>
        </>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_6rem_6rem]">
        <Field label="Nom" id="cat-name"><Input id="cat-name" value={form.name ?? ''} onChange={set('name')} autoFocus /></Field>
        <Field label="Icône" id="cat-icon" hint="Un emoji"><Input id="cat-icon" value={form.icon ?? ''} onChange={set('icon')} maxLength={8} /></Field>
        <Field label="Couleur" id="cat-color"><Input id="cat-color" type="color" value={form.color ?? '#7c8aa5'} onChange={set('color')} className="p-1" /></Field>
        <Field label="Identifiant" id="cat-slug" hint="Dans les fichiers exportés ; déduit du nom si vide" className="sm:col-span-2">
          <Input id="cat-slug" value={form.slug ?? ''} onChange={set('slug')} placeholder="one-piece" />
        </Field>
        <Field label="Ordre" id="cat-order"><Input id="cat-order" type="number" min="0" value={form.order ?? 100} onChange={set('order')} /></Field>
        <Field label="Éditeur" id="cat-publisher" hint="Qui imprime ces cartes : The Pokémon Company, Konami, Panini, Topps…" className="sm:col-span-3">
          <Input id="cat-publisher" value={form.publisher ?? ''} onChange={set('publisher')} maxLength={60} placeholder="The Pokémon Company" />
        </Field>
        <Field label="Description" id="cat-desc" className="sm:col-span-3"><Textarea id="cat-desc" value={form.description ?? ''} onChange={set('description')} /></Field>
      </div>
    </Modal>
  );
}
