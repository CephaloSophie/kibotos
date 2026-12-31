import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { BinderBook } from '../../binders/components/BinderBook.jsx';
import { ThemePicker } from '../../binders/components/ThemePicker.jsx';
import { themeByKey } from '../../binders/domain/binderThemes.js';
import { useSeriesMutations } from '../seriesMutations.js';

/** Création d'une série personnelle, pour les cartes hors catalogue. */
export function NewCustomSeries({ open, onClose, onDone }) {
  const { createCustomSeries } = useSeriesMutations();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [theme, setTheme] = useState('classique');
  const [error, setError] = useState(null);

  const submit = async () => {
    setError(null);
    try {
      const created = await createCustomSeries.mutateAsync({ name, setNumber: code || undefined, theme });
      onDone?.(created.name, created.warning);
      setName('');
      setCode('');
      setTheme('classique');
      onClose?.();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Nouvelle série personnelle"
      subtitle="Pour les cartes qu'aucun import ne déclare"
      footer={(
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={submit} disabled={!name.trim()} loading={createCustomSeries.isPending}>
            Créer
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <Field label="Nom de la série" hint="C'est vous qui le choisissez, et vous pourrez le changer.">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ex. Mes cartes sans série"
            autoFocus
          />
        </Field>
        <Field label="Code court (facultatif)" hint="Sert à numéroter les cartes, ex. « PERSO1 ». Attribué automatiquement si vide.">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="PERSO1"
            maxLength={16}
          />
        </Field>
        <div>
          <span className="mb-1.5 block text-[0.8rem] font-medium text-[var(--text-2)]">Couleur du catalogue</span>
          <div className="flex items-start gap-3">
            <div className="w-20 shrink-0">
              <BinderBook series={{ name: name.trim(), setNumber: code || 'PERSO' }} theme={themeByKey(theme) ?? undefined} compact />
            </div>
            <div className="min-w-0 flex-1">
              <ThemePicker value={theme} onChange={setTheme} series={{ name }} />
            </div>
          </div>
        </div>
        {error && (
          <p className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[0.82rem] text-rose">
            {error}
          </p>
        )}
        <p className="flex items-start gap-1.5 text-[0.76rem] text-faint">
          <Download className="mt-0.5 size-3.5 shrink-0" />
          Une fois créée, ajoutez-y des cartes à la main depuis sa page — nom, numéro, valeur et
          visuel si vous en avez un.
        </p>
      </div>
    </Modal>
  );
}
