import { useState } from 'react';
import { counted } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Select } from '../../../shared/ui/Select.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { BINDER_FORMATS } from '../../binders/domain/binderLayout.js';
import { useSeriesMutations } from '../seriesMutations.js';

/** Ranger plusieurs classeurs d'un coup : leur emplacement, leur format. Ce qu'on laisse vide ne change pas. */
export function WallSettings({ chosen, places, onDone }) {
  const toast = useToast();
  const { setBinders } = useSeriesMutations();
  const [place, setPlace] = useState('');
  const [format, setFormat] = useState('');
  const [rows, cols] = format.split('x').map(Number);
  const binder = { ...(place.trim() ? { place: place.trim() } : {}), ...(format ? { rows, cols } : {}) };

  const apply = (event) => {
    event.preventDefault();
    const binders = [...chosen].map((id) => { const [series, level] = id.split(':'); return { id: series, level: Number(level) }; });
    setBinders.mutateAsync({ binders, binder }).then(
      ({ data }) => { toast.success(`${counted(data.length, 'classeur')} ${data.length > 1 ? 'réglés' : 'réglé'}`); onDone(); },
      (err) => toast.error(err.message),
    );
  };

  return (
    <form
      onSubmit={apply}
      className="tpl-floating-bar sticky z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--line-strong)] bg-[var(--surface-2)] p-3 shadow-xl"
    >
      <p className="flex-1 text-sm font-semibold sm:flex-none" aria-live="polite">{chosen.size ? counted(chosen.size, 'classeur') : 'Touchez des classeurs'}</p>
      <div className="order-1 min-w-0 flex-1 basis-full sm:order-none sm:basis-48">
        <Input value={place} maxLength={60} list="mur-places" onChange={(e) => setPlace(e.target.value)} placeholder="Rangés où ? ex. Salon, étagère 2" aria-label="Emplacement" />
        <datalist id="mur-places">{places.map((p) => <option key={p} value={p} />)}</datalist>
      </div>
      <div className="order-1 flex-1 sm:order-none sm:flex-none"><Select value={format} onChange={(e) => setFormat(e.target.value)} aria-label="Format des pages">
        <option value="">Même format</option>
        {BINDER_FORMATS.map((f) => <option key={f.label} value={`${f.rows}x${f.cols}`}>{f.label}</option>)}
      </Select></div>
      <Button type="submit" variant="primary" className="order-1 sm:order-none" loading={setBinders.isPending} disabled={!chosen.size || !Object.keys(binder).length}>Appliquer</Button>
      <Button type="button" variant="ghost" onClick={onDone}>Annuler</Button>
    </form>
  );
}
