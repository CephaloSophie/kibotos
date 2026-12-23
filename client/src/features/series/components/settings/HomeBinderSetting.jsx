import { Field } from '../../../../shared/ui/Field.jsx';
import { Select } from '../../../../shared/ui/Select.jsx';
import { levelsOf } from '../../domain/levels.js';

/** Le classeur sur lequel l'application mobile s'ouvre. */
export function HomeBinderSetting({ runs, labels, value, onChange }) {
  return (
    <Field
      label="Classeur de l'accueil, sur le téléphone"
      hint="L'application mobile s'ouvre sur lui, et il s'y change aussi d'une étoile. Un seul par collection : le choisir ici le retire d'une autre série."
    >
      <Select value={String(value)} onChange={(e) => onChange(Number(e.target.value))}>
        <option value="0">Aucun — la dernière série ouverte</option>
        {levelsOf(runs).map((n) => (
          <option key={n} value={n}>
            {labels[n] || (runs > 1 ? `Classeur ${n}` : 'Ce classeur')}
          </option>
        ))}
      </Select>
    </Field>
  );
}
