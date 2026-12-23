import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { cx } from '../../../shared/ui/cx.js';

export const PALETTE = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#eab308'];

const EMOJIS = ['★', '❤️', '💎', '🔁', '🔥', '🏆', '🌟', '🎯', '🧊', '⚡'];

export function FavoriteEditor({ value, onClose, onSave }) {
  const [draft, setDraft] = useState(value);
  const open = !!value;

  if (!open || !draft) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={draft._id ? 'Modifier la liste' : 'Nouvelle liste de favoris'}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" disabled={!draft.name?.trim()} onClick={() => onSave(draft)}>
            <Check className="size-4" /> Enregistrer
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Nom de la liste">
          <Input
            autoFocus
            value={draft.name ?? ''}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter' && draft.name?.trim()) onSave(draft); }}
            placeholder="Coups de cœur, à échanger…"
          />
        </Field>

        <Field label="Icône">
          <div className="flex flex-wrap gap-1.5">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setDraft({ ...draft, emoji: e })}
                className={cx(
                  'grid size-9 place-items-center rounded-xl border text-base transition-all',
                  draft.emoji === e
                    ? 'border-volt-400/60 bg-volt-400/15'
                    : 'border-[var(--line)] bg-[var(--surface-2)] hover:border-[var(--line-strong)]',
                )}
              >
                {e}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Couleur">
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setDraft({ ...draft, color: c })}
                className={cx(
                  'size-8 rounded-xl transition-all',
                  draft.color === c ? 'ring-2 ring-offset-2 ring-offset-[var(--surface-1)]' : 'opacity-70 hover:opacity-100',
                )}
                style={{ background: c, '--tw-ring-color': c }}
                aria-label={`Couleur ${c}`}
              />
            ))}
          </div>
        </Field>
      </div>
    </Modal>
  );
}
