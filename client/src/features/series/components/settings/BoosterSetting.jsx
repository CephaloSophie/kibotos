import { Package } from 'lucide-react';
import { Field } from '../../../../shared/ui/Field.jsx';
import { Select } from '../../../../shared/ui/Select.jsx';

const BOOSTER_MAX = 50;

/** Ce qu'un lot d'ajout accepte : réglable sur une série personnelle, dit seulement sur les autres. */
export function BoosterSetting({ series, value, onChange }) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3.5 py-3">
      <h4 className="flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
        <Package className="size-3.5" /> Booster
      </h4>
      {series.custom ? (
        <div className="mt-2 space-y-2">
          <Field label="Cartes par lot d'ajout, au plus" hint="Ce qu'un booster ouvert contient : la fenêtre d'ajout s'y arrête.">
            <Select value={String(value.size)} onChange={(e) => onChange({ ...value, size: Number(e.target.value) })}>
              {Array.from({ length: BOOSTER_MAX }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          </Field>
          <label className="flex items-start gap-2 text-[0.8rem]">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-[var(--accent)]"
              checked={value.countRepeats}
              onChange={(e) => onChange({ ...value, countRepeats: e.target.checked })}
            />
            <span>
              Une carte répétée compte à chaque fois
              <span className="block text-[0.72rem] text-muted">
                Décoché : deux exemplaires de la même carte ne comptent qu'une fois.
              </span>
            </span>
          </label>
        </div>
      ) : (
        <p className="mt-1 text-[0.8rem] text-[var(--text-2)]">
          {series.booster?.size ?? BOOSTER_MAX} {series.booster?.countRepeats ? 'exemplaires' : 'cartes différentes'} au plus par lot d'ajout.
          <span className="block text-[0.72rem] text-muted">
            Réglé par l'administration pour toute la série
            {series.booster?.countRepeats ? '' : ' : une carte répétée ne compte qu\'une fois'}.
          </span>
        </p>
      )}
    </section>
  );
}
