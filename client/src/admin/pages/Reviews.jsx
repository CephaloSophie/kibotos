import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ExternalLink, Inbox, Repeat2, X } from 'lucide-react';
import { useAuth } from '../../auth.jsx';
import {
  Button, Chip, EmptyState, Field, Modal, Pagination, Select, Spinner, Textarea, cx, useToast,
} from '../../components/ui.jsx';
import { adminApi } from '../adminApi.js';
import { PageHeader, Signature, StatusBadge } from '../common.jsx';

const BOXES = [
  { key: 'assigned', label: 'Confiées à moi' },
  { key: 'sent', label: 'Envoyées par moi' },
  { key: 'all', label: 'Toutes' },
];

/** File de validation : ce qu'on vous a assigné, ce que vous avez envoyé. */
export default function Reviews() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const box = params.get('box') ?? 'assigned';
  const status = params.get('status') ?? 'pending';
  const page = Number(params.get('page') ?? 1);
  const focus = params.get('focus');
  const set = (next) => setParams((p) => {
    const q = new URLSearchParams(p);
    for (const [k, v] of Object.entries(next)) { if (v === null || v === '') q.delete(k); else q.set(k, v); }
    if (!('page' in next)) q.delete('page');
    return q;
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'reviews', box, status, page],
    queryFn: () => adminApi.reviews.list({ box, status: status === 'any' ? undefined : status, page, limit: 20 }),
    placeholderData: (prev) => prev,
  });

  return (
    <div>
      <PageHeader
        title="Validations"
        subtitle="Chaque envoi est assigné à une personne : elle seule le tranche."
      />

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {BOXES.filter((b) => b.key !== 'all' || user.role !== 'editor').map((b) => (
          <Chip key={b.key} active={box === b.key} onClick={() => set({ box: b.key })}>{b.label}</Chip>
        ))}
        <span className="mx-1 h-5 w-px bg-[var(--line)]" />
        {[
          ['pending', 'En attente'], ['approved', 'Validées'], ['rejected', 'Refusées'], ['withdrawn', 'Retirées'], ['any', 'Tout'],
        ].map(([k, l]) => (
          <Chip key={k} active={status === k} onClick={() => set({ status: k })}>{l}</Chip>
        ))}
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : !data?.data.length ? (
        <EmptyState icon={Inbox} title="Aucun envoi">
          {box === 'assigned' ? 'Quand un contributeur vous confie une série ou une catégorie, elle apparaît ici.' : 'Rien dans cette liste.'}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {data.data.map((r) => <ReviewCard key={r._id} review={r} highlighted={focus === r._id} />)}
          <Pagination meta={data.meta} onPage={(p) => set({ page: String(p) })} />
        </div>
      )}
    </div>
  );
}

function ReviewCard({ review: r, highlighted }) {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [deciding, setDeciding] = useState(null);
  const [reassigning, setReassigning] = useState(false);

  const mine = r.assignedTo?._id === user._id;
  const own = r.submittedBy?._id === user._id;
  const canDecide = r.status === 'pending' && !own && (mine || user.role === 'superadmin');
  const target = r.type === 'category' ? '/categories' : `/series/${r.targetId}`;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin'] });
  };

  return (
    <article className={cx(
      'surface rounded-2xl border p-4 sm:p-5',
      highlighted ? 'border-[var(--tpl-selected-border)]' : 'border-[var(--line)]',
    )}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.72rem] font-semibold uppercase tracking-wider text-faint">
              {r.type === 'category' ? 'Catégorie' : 'Série'}
            </span>
            <StatusBadge status={r.status} />
          </div>
          <h2 className="mt-1 truncate font-display text-[1.1rem] font-semibold">{r.label}</h2>
          <div className="mt-1 flex flex-col gap-0.5">
            <Signature by={r.submittedBy} at={r.submittedAt} verb="Envoyée par" />
            <span className="text-[0.74rem] text-faint">
              Assignée à <strong className="font-semibold text-[var(--text-2)]">{r.assignedTo?.displayName}</strong>
              {mine && ' (vous)'}
            </span>
            {r.decidedBy && (
              <Signature by={r.decidedBy} at={r.decidedAt} verb={r.status === 'approved' ? 'Validée par' : r.status === 'rejected' ? 'Refusée par' : 'Retirée par'} />
            )}
          </div>
          {r.message && (
            <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-[0.84rem]">« {r.message} »</p>
          )}
          {r.comment && (
            <p className="mt-2 rounded-xl border border-[var(--line)] px-3 py-2 text-[0.84rem] text-muted">
              Réponse : « {r.comment} »
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button as={Link} to={target} variant="ghost" size="sm"><ExternalLink className="size-3.5" /> Ouvrir</Button>
          {r.status === 'pending' && (mine || user.role === 'superadmin') && (
            <Button variant="ghost" size="sm" onClick={() => setReassigning(true)}><Repeat2 className="size-3.5" /> Réassigner</Button>
          )}
          {canDecide && (
            <>
              <Button variant="danger" size="sm" onClick={() => setDeciding('reject')}><X className="size-3.5" /> Refuser</Button>
              <Button variant="success" size="sm" onClick={() => setDeciding('approve')}><Check className="size-3.5" /> Valider</Button>
            </>
          )}
        </div>
      </div>

      <DecideModal
        open={!!deciding}
        decision={deciding}
        review={r}
        onClose={() => setDeciding(null)}
        onDone={(msg) => { toast.success(msg); refresh(); }}
      />
      <ReassignModal
        open={reassigning}
        review={r}
        onClose={() => setReassigning(false)}
        onDone={() => { toast.success('Validation réassignée'); refresh(); }}
      />
    </article>
  );
}

function DecideModal({ open, decision, review, onClose, onDone }) {
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const approve = decision === 'approve';

  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      if (approve) await adminApi.reviews.approve(review._id, comment || undefined);
      else await adminApi.reviews.reject(review._id, comment);
      setComment('');
      onClose();
      onDone(approve ? `« ${review.label} » est publiée` : `« ${review.label} » est renvoyée à son auteur`);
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
      title={approve ? 'Valider et publier' : 'Refuser'}
      subtitle={review.label}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant={approve ? 'success' : 'danger'} onClick={go} loading={busy} disabled={!approve && !comment.trim()}>
            {approve ? 'Valider' : 'Refuser'}
          </Button>
        </>
      )}
    >
      <p className="mb-3 text-[0.84rem] text-muted">
        {approve
          ? 'Une fois validée, elle devient visible de tous les collectionneurs.'
          : 'L\'auteur la retrouve en « Refusée », avec votre commentaire, et peut la renvoyer corrigée.'}
      </p>
      <Field label={approve ? 'Commentaire (facultatif)' : 'Ce qu\'il faut corriger'} id="decision-comment">
        <Textarea id="decision-comment" value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      {error && <p role="alert" className="mt-2 text-[0.82rem] text-rose">{error}</p>}
    </Modal>
  );
}

function ReassignModal({ open, review, onClose, onDone }) {
  const reviewers = useQuery({
    queryKey: ['admin', 'reviewers', 'reassign', review._id],
    queryFn: () => adminApi.reviews.reviewers(review.type, review._id),
    enabled: open,
  });
  const list = (reviewers.data?.data ?? []).filter((u) => u._id !== review.submittedBy?._id && u._id !== review.assignedTo?._id);
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      await adminApi.reviews.reassign(review._id, to || list[0]?._id);
      onClose();
      onDone();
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
      title="Réassigner la validation"
      subtitle={review.label}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={go} loading={busy} disabled={!list.length}>Réassigner</Button>
        </>
      )}
    >
      <Field label="Nouvelle personne" id="reassign-to">
        <Select id="reassign-to" value={to || list[0]?._id || ''} onChange={(e) => setTo(e.target.value)}>
          {list.map((u) => <option key={u._id} value={u._id}>{u.displayName}</option>)}
        </Select>
      </Field>
      {reviewers.isSuccess && !list.length && <p className="mt-2 text-[0.82rem] text-muted">Personne d'autre ne peut valider cet envoi.</p>}
      {error && <p role="alert" className="mt-2 text-[0.82rem] text-rose">{error}</p>}
    </Modal>
  );
}
