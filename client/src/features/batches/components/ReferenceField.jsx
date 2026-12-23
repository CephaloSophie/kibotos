import { forwardRef } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { boosterUnit } from '../domain/draft.js';

/** Le champ de saisie d'une référence — ou, booster plein, l'invitation à valider le lot. */
export const ReferenceField = forwardRef(({ reference, booster, full }, ref) => {
  const { text, type, resolving, error, resolve } = reference;

  if (full) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-volt-400/40 bg-volt-400/10 p-3.5 anim-rise">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
        <div className="text-[0.82rem]">
          <strong className="font-semibold">Booster complet ({booster.size} {boosterUnit(booster)}).</strong>
          <span className="text-muted"> Validez ce lot pour continuer à en ajouter.</span>
        </div>
      </div>
    );
  }

  return (
    <Field
      label="Référence de la carte"
      error={error}
      hint={!error ? 'Ex. 51/103, DLR-51, ou un nom de carte' : undefined}
    >
      <div className="flex gap-2">
        <Input
          ref={ref}
          value={text}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); resolve(text); }
          }}
          placeholder="51/103"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          inputMode="text"
          className="h-12 text-[1rem] font-medium"
        />
        <Button variant="primary" size="lg" loading={resolving} onClick={() => resolve(text)} className="shrink-0 px-4">
          <Plus className="size-5" />
          <span className="max-[380px]:sr-only">Ajouter</span>
        </Button>
      </div>
    </Field>
  );
});
ReferenceField.displayName = 'ReferenceField';
