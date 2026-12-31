import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { collectionApi } from '../../collection/collectionApi.js';
import { authApi } from '../authApi.js';

const PARTS = [
  'vos cartes, vos doublons et leurs dates',
  'vos classeurs, leurs couvertures et vos objectifs',
  'vos favoris, vos étiquettes et vos échanges',
  'vos séries personnelles et leurs visuels',
  'vos diamants, vos scans et votre VIP',
];

/** Supprimer son compte : ce qui part, la copie à prendre avant, puis deux confirmations. */
export function DeleteAccount({ username }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ password: '', username: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const confirmed = form.password && form.username.trim().toLowerCase() === username;

  const close = () => { setOpen(false); setForm({ password: '', username: '' }); setError(null); };
  const change = (field) => (e) => { setError(null); setForm((f) => ({ ...f, [field]: e.target.value })); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.deleteMe(form);
      // Rechargement complet : rien de ce compte ne reste en mémoire dans la page.
      window.location.assign('/');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-[0.84rem] text-[var(--text-2)]">Votre collection et votre compte seront effacés pour toujours.</p>
        <Button variant="danger" onClick={() => setOpen(true)}><Trash2 className="size-4" /> Supprimer mon compte</Button>
      </div>

      <Modal open={open} onClose={close} title="Supprimer mon compte" subtitle="Personne ne pourra revenir en arrière">
        <form id="delete-account" onSubmit={submit} className="space-y-5">
          <div>
            <p className="mb-2 text-[0.86rem] font-medium">Ce qui sera effacé :</p>
            <ul className="list-disc space-y-1 pl-5 text-[0.84rem] text-[var(--text-2)]">
              {PARTS.map((part) => <li key={part}>{part}</li>)}
            </ul>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] p-4">
            <p className="max-w-xs text-[0.82rem] text-[var(--text-2)]">Gardez une copie : elle se recharge dans un nouveau compte.</p>
            <Button as="a" href={collectionApi.exportUrl()} download><Download className="size-4" /> Télécharger ma collection</Button>
          </div>
          <Field label="Votre mot de passe" id="del-password" error={error}>
            <Input id="del-password" type="password" autoComplete="current-password" value={form.password} onChange={change('password')} />
          </Field>
          <Field label={`Retapez votre identifiant : ${username}`} id="del-username">
            <Input id="del-username" autoComplete="off" autoCapitalize="none" spellCheck={false} value={form.username} onChange={change('username')} />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={close} type="button">Garder mon compte</Button>
            <Button variant="danger" type="submit" loading={busy} disabled={!confirmed}>Tout effacer</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
