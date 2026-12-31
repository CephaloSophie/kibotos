import { Field } from '../../../shared/ui/Field.jsx';
import { Select } from '../../../shared/ui/Select.jsx';

/** Quel tirage part, ou arrive ; rien à demander d'une carte qui n'en a qu'un. */
export function PrintingField({ label, hint, automatic, options, value, onChange }) {
  if (options.length < 2) return null;
  return (
    <Field label={label} hint={hint}>
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        {automatic ? <option value="">{automatic}</option> : null}
        {options.map(({ name, held }) => <option key={name} value={name}>{held ? `${name} (×${held})` : name}</option>)}
      </Select>
    </Field>
  );
}
