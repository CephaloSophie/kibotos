import { Stepper } from '../../../../shared/ui/Stepper.jsx';
import { capacityText, SHEET_COUNTS } from '../../domain/physicalBinder.js';
import { Choices } from './Choices.jsx';

/** Combien de feuilles a le classeur ; au-delà, la série continue dans un second tome. */
export function SheetCount({ layout, volumes, onChange }) {
  const { sheets } = layout;
  const options = [{ value: null, label: 'Au plus juste' }, ...SHEET_COUNTS.map((n) => ({ value: n, label: `${n} feuilles` }))];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Choices label="Nombre de feuilles" options={options} value={sheets ?? null} onChange={onChange} />
        {sheets && <Stepper label="Feuilles" value={sheets} min={1} max={200} onChange={onChange} />}
      </div>
      <p className="text-[0.78rem] text-muted">
        {capacityText(layout)}
        {sheets && volumes > 1 ? ` — la série en demande plus : ${volumes} tomes, l'un à la suite de l'autre.` : ''}
      </p>
    </div>
  );
}
