import { Field } from '../../../../shared/ui/Field.jsx';
import { Select } from '../../../../shared/ui/Select.jsx';
import { useBinderLimits } from '../../../binders/binderQueries.js';
import { MAX_LEVELS } from '../../domain/levels.js';

/** Combien de fois on fait la série, dans la limite des classeurs du compte. */
export function RunsSetting({ series, value, onChange }) {
  const limits = useBinderLimits();
  const held = series.stats?.maxCopies ?? 1;
  // Une série suivie prend un classeur par fois : ce qu'elle occupe déjà, plus ce qui reste libre.
  const maxRuns = series.tracked && limits.data
    ? Math.min(MAX_LEVELS, Math.max(1, (series.runs ?? 1) + limits.data.remaining))
    : MAX_LEVELS;

  return (
    <Field
      label="Combien de fois je fais cette série"
      hint={`Vous avez de quoi la faire ${held} fois d'après vos exemplaires.`}
    >
      <Select value={String(value)} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: MAX_LEVELS }, (_, i) => i + 1).map((n) => (
          <option key={n} value={n} disabled={n > maxRuns && n > (series.runs ?? 1)}>
            {n} fois{n === held ? ' — ce que vous détenez' : ''}{n > maxRuns && n > (series.runs ?? 1) ? ' — limite de classeurs' : ''}
          </option>
        ))}
      </Select>
      {limits.data && series.tracked && (
        <p className="mt-1.5 text-[0.75rem] text-faint">
          Chaque fois est un classeur de « Mes séries » : {limits.data.used} sur {limits.data.max} occupés.
          {maxRuns < MAX_LEVELS && ` Cette série peut aller jusqu'à ${maxRuns} fois.`}
        </p>
      )}
    </Field>
  );
}
