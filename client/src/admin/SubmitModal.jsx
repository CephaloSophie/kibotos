import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { Button, Field, Modal, Select, Textarea } from '../components/ui.jsx';
import { adminApi } from './adminApi.js';

/**
 * Envoi en validation : on choisit **la personne** qui validera, parmi les
 * comptes de rôle supérieur. Elle seule verra l'envoi dans sa file.
 */
export function SubmitModal({ open, onClose, type = 'series', label, onSubmit }) {
  const reviewers = useQuery({
    queryKey: ['admin', 'reviewers', type],
    queryFn: () => adminApi.reviews.reviewers(type),
    enabled: open,
  });
  const list = reviewers.data?.data ?? [];
  const [assignedTo, setAssignedTo] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open) { setMessage(''); setError(null); }
  }, [open]);
  useEffect(() => {
    if (list.length && !list.some((u) => u._id === assignedTo)) setAssignedTo(list[0]._id);
  }, [list, assignedTo]);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ assignedTo, message: message.trim() || undefined });
      onClose();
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
      title="Envoyer en validation"
      subtitle={label}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={send} loading={busy} disabled={!assignedTo}>
            <Send className="size-4" /> Envoyer
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        <Field
          label="Validée par"
          id="reviewer"
          hint={type === 'category'
            ? 'Une catégorie se fait valider par un super administrateur.'
            : 'Un administrateur ou un super administrateur ; on ne valide jamais son propre envoi.'}
        >
          <Select id="reviewer" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} disabled={!list.length}>
            {list.map((u) => (
              <option key={u._id} value={u._id}>{u.displayName} ({u.role === 'superadmin' ? 'super administrateur' : 'administrateur'})</option>
            ))}
          </Select>
        </Field>
        {reviewers.isSuccess && !list.length && (
          <p className="text-[0.82rem] text-rose">Aucun compte ne peut valider votre envoi pour l'instant.</p>
        )}
        <Field label="Message" id="submit-msg" hint="Facultatif : ce qui a changé, ce qu'il faut regarder.">
          <Textarea id="submit-msg" value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        {error && <p role="alert" className="text-[0.82rem] text-rose">{error}</p>}
      </div>
    </Modal>
  );
}
