import { useState } from 'react';
import { Calendar, Layers } from 'lucide-react';
import { today } from '../../../shared/format/dates.js';
import { Field } from '../../../shared/ui/Field.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { cx } from '../../../shared/ui/cx.js';

/** Série visée et date d'obtention du lot : une ligne repliée sur petit écran. */
export function BatchTarget({ series, seriesId, onSeries, acquiredAt, onDate }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-left text-[0.8rem] lg:hidden"
      >
        <Layers className="size-4 shrink-0 text-[var(--text-3)]" />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-medium">{series.find((x) => x._id === seriesId)?.name ?? 'Série déduite de la référence'}</span>
          <span className="text-muted"> · {acquiredAt === today() ? "aujourd'hui" : acquiredAt.split('-').reverse().join('/')}</span>
        </span>
        <span className="shrink-0 text-[0.74rem] font-semibold text-accent">{open ? 'Fermer' : 'Modifier'}</span>
      </button>

      <div className={cx('grid gap-3 sm:grid-cols-2', !open && 'max-lg:hidden')}>
        <Field label="Série visée" hint="Utilisée quand la référence n'indique pas la série">
          <Select value={seriesId} onChange={(e) => onSeries(e.target.value)}>
            <option value="">Déduire de la référence</option>
            {series.map((s) => (
              <option key={s._id} value={s._id}>{s.name} ({s.setNumber})</option>
            ))}
          </Select>
        </Field>

        <Field label="Date d'obtention" hint="Appliquée aux cartes de ce lot">
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
            <Input type="date" value={acquiredAt} max={today()} onChange={(e) => onDate(e.target.value)} className="pl-9" />
          </div>
        </Field>
      </div>
    </>
  );
}
